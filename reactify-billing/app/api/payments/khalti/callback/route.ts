import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { khaltiConfigured, khaltiLookup } from "@/lib/payments/khalti";

export async function GET(request: NextRequest) {
  const pidx = request.nextUrl.searchParams.get("pidx");
  // The start route sends order.id as purchase_order_id. Never look up an
  // order by its number: numbers repeat in each business.
  const orderId = request.nextUrl.searchParams.get("purchase_order_id");

  if (!khaltiConfigured()) {
    return NextResponse.redirect(new URL("/?error=Khalti%20is%20not%20configured", request.url));
  }

  if (!pidx || !orderId) {
    return NextResponse.redirect(new URL("/?error=Bad%20Khalti%20response", request.url));
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { business: true, payments: true },
  });
  if (!order) {
    return NextResponse.redirect(new URL("/?error=Order%20not%20found", request.url));
  }

  const orderUrl = new URL(
    `/store/${order.business.slug}/order/${order.id}`,
    request.url,
  );

  // A repeated callback for an order that is already paid is harmless.
  if (order.payments.some((payment) => payment.status === "PAID")) {
    return NextResponse.redirect(orderUrl);
  }

  // The payment id must be the one saved for this order at start.
  const pending = order.payments.find(
    (payment) => payment.status !== "PAID" && payment.reference === pidx,
  );
  if (!pending) {
    return NextResponse.redirect(
      new URL(`${orderUrl.pathname}?error=Payment%20does%20not%20match%20this%20order`, request.url),
    );
  }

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
      prisma.payment.update({
        where: { id: pending.id },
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
