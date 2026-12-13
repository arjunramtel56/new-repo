// SMS adapter for Nepali gateways (Sparrow SMS and Aakash SMS).
// Keys come from .env only. Without a key the call does nothing and returns false.

type SmsResult = { ok: boolean; message: string };

export const SMS_ENABLED = Boolean(process.env.SMS_API_TOKEN);

export function smsEnabled() {
  return Boolean(process.env.SMS_API_TOKEN);
}

export async function sendSms(toPhone: string, message: string): Promise<SmsResult> {
  const token = process.env.SMS_API_TOKEN;
  const from = process.env.SMS_FROM_IDENTITY ?? "Reactify";
  const provider = (process.env.SMS_PROVIDER ?? "sparrow").toLowerCase();

  if (!token) {
    return { ok: false, message: "SMS is not configured. Add SMS_API_TOKEN to .env." };
  }
  if (!toPhone) {
    return { ok: false, message: "Phone number is missing." };
  }

  // Nepali numbers are stored as 98xxxxxxxx. Gateways want the 977 prefix.
  const phone = toPhone.replace(/\D/g, "").replace(/^0+/, "");
  const full = phone.startsWith("977") ? phone : `977${phone}`;

  const body =
    provider === "aakash"
      ? new URLSearchParams({ auth_token: token, to: full, text: message })
      : new URLSearchParams({ token, from, to: full, text: message });

  const endpoint =
    provider === "aakash"
      ? "https://sms.aakashsms.com/sms/v3/send"
      : "https://api.sparrowsms.com/v2/sms/";

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!response.ok) {
      return { ok: false, message: `SMS gateway error ${response.status}.` };
    }
    return { ok: true, message: "SMS sent." };
  } catch (error) {
    return { ok: false, message: (error as Error).message };
  }
}

export function orderSmsText(input: {
  business: string;
  orderNumber: string;
  totalNpr: string;
}) {
  return `${input.business}: order ${input.orderNumber} received. Total NPR ${input.totalNpr}. Thank you.`;
}

export function dueSmsText(input: {
  business: string;
  invoiceNumber: string;
  dueNpr: string;
}) {
  return `${input.business}: invoice ${input.invoiceNumber} has NPR ${input.dueNpr} due. Please pay soon.`;
}
