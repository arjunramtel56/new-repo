// Fonepay QR adapter. The merchant scans a QR that carries the amount and
// reference, then confirms the payment. Signing uses HMAC-SHA256.
import { createHmac } from "node:crypto";

export type FonepayQrInput = {
  amountPaisa: number;
  reference: string;
  remarks?: string;
};

export function fonepayConfigured() {
  return Boolean(process.env.FONEPAY_SECRET_KEY && process.env.FONEPAY_MERCHANT_CODE);
}

/**
 * Build the payload string that goes into the QR code.
 * Format: MERCHANT|AMOUNT|REFERENCE|REMARKS
 */
export function buildQrPayload({ amountPaisa, reference, remarks }: FonepayQrInput) {
  const merchant = process.env.FONEPAY_MERCHANT_CODE ?? "TESTMERCHANT";
  const amount = (amountPaisa / 100).toFixed(2);
  return [merchant, amount, reference, remarks ?? "Reactify"].join("|");
}

/** HMAC-SHA256 signature of the payload, lowercase hex. */
export function signPayload(payload: string) {
  const secret = process.env.FONEPAY_SECRET_KEY ?? "";
  return createHmac("sha256", secret).update(payload).digest("hex");
}

/** Fonepay sends the signature back. Compare it in constant time. */
export function verifySignature(payload: string, signature: string) {
  if (!fonepayConfigured()) return false;
  const expected = signPayload(payload);
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}
