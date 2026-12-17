// Nepal VAT helpers. 13% is the standard rate, 5% and 0% are also allowed.
export {
  DIGITAL_PAYMENT_METHODS,
  DIGITAL_VAT_DISCOUNT_BP,
  VAT_RATE_BP,
  VAT_RATES_BP,
  calcTotals,
  digitalVatDiscount,
  isDigitalPaymentMethod,
  isVatRateBp,
  vatRateBpOf,
} from "../vat";
export type { Totals, TotalsInput, VatRateBp, VatRateSummary } from "../vat";

/** VAT on a taxable amount. 1300 bp = 13%. */
export function vatFromTaxable(taxablePaisa: number, rateBp = 1300): number {
  return Math.round((Math.max(0, taxablePaisa) * rateBp) / 10000);
}

/** Price with VAT added. */
export function addVat(taxablePaisa: number, rateBp = 1300) {
  const vatPaisa = vatFromTaxable(taxablePaisa, rateBp);
  return { taxablePaisa, vatPaisa, totalPaisa: taxablePaisa + vatPaisa };
}

/** Split a VAT-inclusive price into taxable amount and VAT. */
export function splitVatIncluded(totalPaisa: number, rateBp = 1300) {
  const taxablePaisa = Math.round((Math.max(0, totalPaisa) * 10000) / (10000 + rateBp));
  return { taxablePaisa, vatPaisa: totalPaisa - taxablePaisa, totalPaisa };
}
