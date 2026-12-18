// VAT in Nepal. Rates are stored in basis points: 1300 = 13.00%.
// 13% is the standard rate. 5% applies to a few services. 0% is exempt.
export const VAT_RATE_BP = 1300;
export const VAT_RATES_BP = [0, 500, 1300] as const;
export type VatRateBp = (typeof VAT_RATES_BP)[number];

/** True when the value is one of the allowed Nepal VAT rates. */
export function isVatRateBp(value: unknown): value is VatRateBp {
  return VAT_RATES_BP.includes(Number(value) as VatRateBp);
}

/** Pick a valid rate, or the fallback when the value is missing or wrong. */
export function vatRateBpOf(value: unknown, fallback: number): number {
  return isVatRateBp(value) ? Number(value) : fallback;
}

// Nepal gives a 10% discount on the VAT amount when the whole bill is paid by
// a digital method (wallet, card or bank).
export const DIGITAL_VAT_DISCOUNT_BP = 1000;
export const DIGITAL_PAYMENT_METHODS = ["ESEWA", "KHALTI", "FONEPAY", "CARD", "BANK"] as const;

export function isDigitalPaymentMethod(method: string): boolean {
  return (DIGITAL_PAYMENT_METHODS as readonly string[]).includes(method);
}

/** 10% of the VAT amount, rounded to the nearest paisa. */
export function digitalVatDiscount(vatPaisa: number): number {
  return Math.round((Math.max(0, vatPaisa) * DIGITAL_VAT_DISCOUNT_BP) / 10000);
}

export type TotalsInput = {
  lines: {
    quantity: number;
    unitPricePaisa: number;
    discountPaisa: number;
    /** Per-line rate. When missing, vatRateBp is used. */
    taxRateBp?: number;
  }[];
  invoiceDiscountPaisa: number;
  vatRateBp: number;
};

export type VatRateSummary = {
  rateBp: number;
  taxablePaisa: number;
  vatPaisa: number;
};

export type Totals = {
  subtotalPaisa: number;
  discountPaisa: number;
  taxablePaisa: number;
  vatPaisa: number;
  totalPaisa: number;
  /** VAT grouped by rate, highest rate first. Empty when no line is taxable. */
  vatLines: VatRateSummary[];
};

export function calcTotals({
  lines,
  invoiceDiscountPaisa,
  vatRateBp,
}: TotalsInput): Totals {
  const lineNet = lines.map((line) => {
    const gross = Math.round(line.unitPricePaisa * line.quantity);
    return Math.max(0, gross - Math.max(0, line.discountPaisa));
  });

  const subtotalPaisa = lineNet.reduce((sum, value) => sum + value, 0);
  const discountPaisa = Math.min(Math.max(0, invoiceDiscountPaisa), subtotalPaisa);
  const taxablePaisa = subtotalPaisa - discountPaisa;

  // Share the invoice discount across the lines, in proportion to line value.
  const shares = lineNet.map((net) =>
    subtotalPaisa > 0 ? Math.floor((discountPaisa * net) / subtotalPaisa) : 0,
  );
  let rest = discountPaisa - shares.reduce((sum, value) => sum + value, 0);
  for (let index = 0; index < shares.length && rest > 0; index += 1) {
    const room = lineNet[index] - shares[index];
    const add = Math.min(room, rest);
    shares[index] += add;
    rest -= add;
  }

  const byRate = new Map<number, VatRateSummary>();
  let vatPaisa = 0;
  lines.forEach((line, index) => {
    const rate = line.taxRateBp ?? vatRateBp;
    const lineTaxable = Math.max(0, lineNet[index] - shares[index]);
    const lineVat = Math.round((lineTaxable * rate) / 10000);
    vatPaisa += lineVat;
    const row = byRate.get(rate) ?? { rateBp: rate, taxablePaisa: 0, vatPaisa: 0 };
    row.taxablePaisa += lineTaxable;
    row.vatPaisa += lineVat;
    byRate.set(rate, row);
  });

  const vatLines = [...byRate.values()]
    .filter((row) => row.taxablePaisa > 0)
    .sort((a, b) => b.rateBp - a.rateBp);

  return {
    subtotalPaisa,
    discountPaisa,
    taxablePaisa,
    vatPaisa,
    totalPaisa: taxablePaisa + vatPaisa,
    vatLines,
  };
}

// Client-facing invoice: 60% of the invoice total is taxable and 40% is
// non-taxable. The two parts always add up to the exact stored total.
export const CLIENT_TAXABLE_SHARE_BP = 6000;

export function splitClientInvoiceTax(totalPaisa: number): {
  taxablePaisa: number;
  nonTaxablePaisa: number;
} {
  const total = Math.max(0, Math.round(totalPaisa));
  const taxablePaisa = Math.round((total * CLIENT_TAXABLE_SHARE_BP) / 10000);
  return { taxablePaisa, nonTaxablePaisa: total - taxablePaisa };
}
