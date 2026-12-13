import crypto from "node:crypto";

// eSewa ePay v2. Amounts use NPR rupees as a string with 2 decimals.
const BASE_URL =
  process.env.ESEWA_BASE_URL ?? "https://rc-epay.esewa.com.np/api/epay/main/v2/form";

export function esewaConfigured() {
  return Boolean(process.env.ESEWA_PRODUCT_CODE && process.env.ESEWA_SECRET_KEY);
}

export function esewaSignature(message: string) {
  return crypto
    .createHmac("sha256", process.env.ESEWA_SECRET_KEY ?? "")
    .update(message)
    .digest("base64");
}

export function buildEsewaPayload({
  amountPaisa,
  transactionUuid,
  successUrl,
  failureUrl,
}: {
  amountPaisa: number;
  transactionUuid: string;
  successUrl: string;
  failureUrl: string;
}) {
  const totalAmount = (amountPaisa / 100).toFixed(2);
  const productCode = process.env.ESEWA_PRODUCT_CODE ?? "";
  const signedFieldNames = "total_amount,transaction_uuid,product_code";
  const signature = esewaSignature(
    `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${productCode}`,
  );

  return {
    action: BASE_URL,
    fields: {
      amount: totalAmount,
      tax_amount: "0",
      total_amount: totalAmount,
      transaction_uuid: transactionUuid,
      product_code: productCode,
      product_service_charge: "0",
      product_delivery_charge: "0",
      success_url: successUrl,
      failure_url: failureUrl,
      signed_field_names: signedFieldNames,
      signature,
    },
  };
}

export type EsewaCallback = {
  status?: string;
  total_amount?: string;
  transaction_uuid?: string;
  product_code?: string;
  signed_field_names?: string;
  signature?: string;
  [key: string]: string | undefined;
};

export function parseEsewaCallback(data: string): EsewaCallback | null {
  try {
    const decoded = JSON.parse(Buffer.from(data, "base64").toString("utf8")) as EsewaCallback;
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Checks the eSewa signature over the fields named in `signed_field_names`.
 * Without a good signature the callback is not from eSewa.
 */
export function verifyEsewaCallback(decoded: EsewaCallback) {
  if (!decoded.signature || !decoded.signed_field_names) return false;
  const names = decoded.signed_field_names
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  if (names.length === 0) return false;

  const message = names.map((name) => `${name}=${decoded[name] ?? ""}`).join(",");
  const expected = esewaSignature(message);
  const given = decoded.signature.trim();

  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
