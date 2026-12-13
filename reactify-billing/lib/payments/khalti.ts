const BASE_URL = process.env.KHALTI_BASE_URL ?? "https://a.khalti.com/api/v2";

export function khaltiConfigured() {
  return Boolean(process.env.KHALTI_SECRET_KEY);
}

export async function khaltiInitiate({
  amountPaisa,
  purchaseOrderId,
  purchaseOrderName,
  returnUrl,
  websiteUrl,
  customer,
}: {
  amountPaisa: number;
  purchaseOrderId: string;
  purchaseOrderName: string;
  returnUrl: string;
  websiteUrl: string;
  customer: { name: string; phone: string; email?: string };
}) {
  const response = await fetch(`${BASE_URL}/epayment/initiate/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
    },
    body: JSON.stringify({
      return_url: returnUrl,
      website_url: websiteUrl,
      amount: amountPaisa,
      purchase_order_id: purchaseOrderId,
      purchase_order_name: purchaseOrderName,
      customer_info: customer,
    }),
  });

  if (!response.ok) {
    throw new Error("Khalti did not accept the payment.");
  }

  return (await response.json()) as { pidx: string; payment_url: string };
}

export async function khaltiLookup(pidx: string) {
  const response = await fetch(`${BASE_URL}/epayment/lookup/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
    },
    body: JSON.stringify({ pidx }),
  });

  if (!response.ok) {
    throw new Error("Khalti lookup failed.");
  }

  return (await response.json()) as {
    status: string;
    transaction_id?: string;
    amount?: number;
  };
}
