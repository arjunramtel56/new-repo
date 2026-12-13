import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { khaltiConfigured, khaltiLookup } from "@/lib/payments/khalti";

export async function GET(request: NextRequest) {
  const pidx = request.nextUrl.searchParams.get("pidx");
  const purchaseOrderId = request.nextUrl.searchParams.get("purchase_order_id");

  if (!khaltiConfigured()) {
    return NextResponse.redirect(new URL("/?error=Khalti%20is%20not%20configured", request.url));
  }

  if (!pidx || !purchaseOrderId) {
    return NextResponse.redirect(new URL("/?error=Bad%20Khalti%20response", request.url));
  }

  const order = await prisma.order.findFirst({
    where: { number: purchaseOrderId },
    include: { business: true },
  });
  if (!order) {
    return NextResponse.redirect(new URL("/?error=Order%20not%20found", request.url));
  }

  const orderUrl = new URL(
    `/store/${order.business.slug}/order/${order.id}`,
    request.url,
  );

  try {
    const lookup = await khaltiLookup(pidx);
    if (lookup.status !== "Completed") {
      return NextResponse.redirect(
        new URL(`${orderUrl.pathname}?error=Payment%20not%20completed`, request.url),
      );
    }
    if (lookup.amount !== undefined && lookup.amount !== order.totalPaisa) {
      return NextResponse.redirect(
        new URL(`${orderUrl.pathname}?error=Amount%20mismatch`, request.url),
      );
    }

    await prisma.$transaction([
      prisma.payment.updateMany({
        where: { orderId: order.id, status: { not: "PAID" } },
        data: {
          status: "PAID",
          reference: lookup.transaction_id ?? pidx,
          paidAt: new Date(),
        },
      }),
      prisma.order.update({
        where: { id: order.id },
        data: { status: "CONFIRMED" },
      }),
    ]);

    return NextResponse.redirect(orderUrl);
  } catch {
    return NextResponse.redirect(
      new URL(`${orderUrl.pathname}?error=Khalti%20verification%20failed`, request.url),
    );
  }
}
