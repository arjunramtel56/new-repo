import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { parseEsewaCallback, verifyEsewaCallback } from "@/lib/payments/esewa";

export async function GET(request: NextRequest) {
  const data = request.nextUrl.searchParams.get("data");
  const decoded = data ? parseEsewaCallback(data) : null;

  if (!decoded?.transaction_uuid) {
    return NextResponse.redirect(new URL("/?error=Bad%20eSewa%20response", request.url));
  }

  const order = await prisma.order.findUnique({
    where: { id: decoded.transaction_uuid },
    include: { business: true, payments: true },
  });
  if (!order) {
    return NextResponse.redirect(new URL("/?error=Order%20not%20found", request.url));
  }

  const orderPath = `/store/${order.business.slug}/order/${order.id}`;
  const orderUrl = new URL(orderPath, request.url);

  if (order.status === "CANCELLED") {
    return NextResponse.redirect(
      new URL(`${orderPath}?error=Cancelled%20orders%20cannot%20be%20paid`, request.url),
    );
  }

  if (order.payments.some((payment) => payment.status === "PAID")) {
    return NextResponse.redirect(orderUrl);
  }
  if (decoded.status !== "COMPLETE") return NextResponse.redirect(orderUrl);

  // The callback must carry a good eSewa signature. A missing signature is a
  // failed check, never a skip.
  if (!verifyEsewaCallback(decoded)) {
    return NextResponse.redirect(
      new URL(`${orderPath}?error=Bad%20signature`, request.url),
    );
  }

  const productCode = process.env.ESEWA_PRODUCT_CODE ?? "";
  if (productCode && decoded.product_code && decoded.product_code !== productCode) {
    return NextResponse.redirect(
      new URL(`${orderPath}?error=Wrong%20product`, request.url),
    );
  }

  const amountPaisa = Math.round(Number(decoded.total_amount) * 100);
  if (!Number.isFinite(amountPaisa) || amountPaisa !== order.totalPaisa) {
    return NextResponse.redirect(
      new URL(`${orderPath}?error=Amount%20mismatch`, request.url),
    );
  }

  const paid = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: { id: order.id, status: { not: "CANCELLED" } },
      data: { status: "CONFIRMED" },
    });
    if (updated.count === 0) return false;
    await tx.payment.updateMany({
      where: { orderId: order.id, status: { not: "PAID" } },
      data: { status: "PAID", reference: decoded.transaction_uuid, paidAt: new Date() },
    });
    return true;
  });
  if (!paid) {
    return NextResponse.redirect(
      new URL(`${orderPath}?error=Cancelled%20orders%20cannot%20be%20paid`, request.url),
    );
  }

  return NextResponse.redirect(orderUrl);
}
