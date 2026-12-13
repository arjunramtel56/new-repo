import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { buildEsewaPayload, esewaConfigured } from "@/lib/payments/esewa";

function page(message: string, status = 400) {
  return new Response(
    `<!doctype html><html><body style="font-family:system-ui;padding:40px">
      <h1 style="font-size:20px">${message}</h1>
      <p><a href="/">Go back</a></p>
    </body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

export async function GET(request: NextRequest) {
  const orderId = request.nextUrl.searchParams.get("orderId");
  if (!orderId) return page("Missing order.");

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { business: true, payments: true },
  });
  if (!order) return page("Order not found.");

  if (order.payments.some((payment) => payment.status === "PAID")) {
    return Response.redirect(
      new URL(`/store/${order.business.slug}/order/${order.id}`, request.url),
      303,
    );
  }

  if (!esewaConfigured()) {
    return page(
      "eSewa is not configured. Ask the store owner to add the eSewa keys.",
      503,
    );
  }

  const origin = request.nextUrl.origin;
  const payload = buildEsewaPayload({
    amountPaisa: order.totalPaisa,
    transactionUuid: order.id,
    successUrl: `${origin}/api/payments/esewa/callback`,
    failureUrl: `${origin}/store/${order.business.slug}/order/${order.id}?error=Payment%20failed`,
  });

  const inputs = Object.entries(payload.fields)
    .map(
      ([name, value]) =>
        `<input type="hidden" name="${name}" value="${String(value).replace(/"/g, "&quot;")}" />`,
    )
    .join("\n");

  return new Response(
    `<!doctype html><html><body onload="document.forms[0].submit()">
      <form method="POST" action="${payload.action}">${inputs}</form>
      <p style="font-family:system-ui;padding:20px">Taking you to eSewa…</p>
    </body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );
}
