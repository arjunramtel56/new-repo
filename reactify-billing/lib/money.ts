// Money is stored as integer paisa. NPR 1 = 100 paisa.
export const CURRENCY = "NPR";

const npr = new Intl.NumberFormat("en-NP", {
  style: "currency",
  currency: "NPR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPaisa(paisa: number): string {
  return npr.format(paisa / 100);
}

export function paisaToInput(paisa: number): string {
  return (paisa / 100).toFixed(2);
}

export function nprToPaisa(value: string | number): number {
  const number = typeof value === "number" ? value : Number(value.replace(/,/g, ""));
  if (!Number.isFinite(number)) return 0;
  return Math.round(number * 100);
}

export function multiplyPaisa(unitPricePaisa: number, quantity: number): number {
  return Math.round(unitPricePaisa * quantity);
}
