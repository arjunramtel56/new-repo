import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { khaltiConfigured, khaltiInitiate } from "@/lib/payments/khalti";

export async function GET(request: NextRequest) {
  const orderId = request.nextUrl.searchParams.get("orderId");
  if (!orderId) {
    return NextResponse.json({ error: "Missing order" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { business: true, payments: true, customer: true },
  });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const origin = request.nextUrl.origin;
  const orderUrl = `${origin}/store/${order.business.slug}/order/${order.id}`;

  if (order.payments.some((payment) => payment.status === "PAID")) {
    return NextResponse.redirect(orderUrl);
  }

  if (!khaltiConfigured()) {
    return NextResponse.redirect(`${orderUrl}?error=Khalti%20is%20not%20configured`);
  }

  try {
    const result = await khaltiInitiate({
      amountPaisa: order.totalPaisa,
      // Khalti sends this back as purchase_order_id. Use the order id:
      // order numbers repeat in every business.
      purchaseOrderId: order.id,
      purchaseOrderName: `Order ${order.number}`,
      returnUrl: `${origin}/api/payments/khalti/callback`,
      websiteUrl: origin,
      customer: {
        name: order.shipName,
        phone: order.shipPhone,
        email: order.customer?.email ?? undefined,
      },
    });

    const pending = order.payments.find((payment) => payment.status !== "PAID");
    if (pending) {
      await prisma.payment.update({
        where: { id: pending.id },
        data: { reference: result.pidx },
      });
    }

    return NextResponse.redirect(result.payment_url);
  } catch {
    return NextResponse.redirect(`${orderUrl}?error=Khalti%20failed`);
  }
}
