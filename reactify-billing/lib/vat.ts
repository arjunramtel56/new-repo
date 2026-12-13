// VAT in Nepal: 13%. Rates are stored in basis points: 1300 = 13.00%.
export const VAT_RATE_BP = 1300;

export type TotalsInput = {
  lines: { quantity: number; unitPricePaisa: number; discountPaisa: number }[];
  invoiceDiscountPaisa: number;
  vatRateBp: number;
};

export type Totals = {
  subtotalPaisa: number;
  discountPaisa: number;
  taxablePaisa: number;
  vatPaisa: number;
  totalPaisa: number;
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
  const vatPaisa = Math.round((taxablePaisa * vatRateBp) / 10000);

  return {
    subtotalPaisa,
    discountPaisa,
    taxablePaisa,
    vatPaisa,
    totalPaisa: taxablePaisa + vatPaisa,
  };
}
