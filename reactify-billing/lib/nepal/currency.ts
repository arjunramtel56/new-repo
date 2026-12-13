// Nepali rupee formatting. Money is stored as integer paisa (1 NPR = 100 paisa).
export { CURRENCY, formatPaisa, paisaToInput, nprToPaisa } from "../money";

export const NPR_SYMBOL = "Rs.";

/** Plain number with two decimals and no currency word. */
export function formatAmount(paisa: number): string {
  return (paisa / 100).toLocaleString("en-NP", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Amount in words, used on invoices. */
export function amountInWords(paisa: number): string {
  const rupees = Math.floor(Math.abs(paisa) / 100);
  const paisaPart = Math.abs(paisa) % 100;
  const words = numberToWords(rupees);
  const tail = paisaPart > 0 ? ` and ${numberToWords(paisaPart)} paisa` : "";
  return `${paisa < 0 ? "Minus " : ""}${words} rupees${tail} only`;
}

const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
  "seventeen", "eighteen", "nineteen",
];
const TENS = [
  "", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety",
];

function belowThousand(value: number): string {
  if (value < 20) return ONES[value];
  if (value < 100) {
    const ten = Math.floor(value / 10);
    const rest = value % 10;
    return rest ? `${TENS[ten]} ${ONES[rest]}` : TENS[ten];
  }
  const hundred = Math.floor(value / 100);
  const rest = value % 100;
  return rest ? `${ONES[hundred]} hundred ${belowThousand(rest)}` : `${ONES[hundred]} hundred`;
}

function numberToWords(value: number): string {
  if (value === 0) return "zero";
  const parts: string[] = [];
  const crore = Math.floor(value / 10_000_000);
  const lakh = Math.floor((value % 10_000_000) / 100_000);
  const thousand = Math.floor((value % 100_000) / 1000);
  const rest = value % 1000;

  if (crore) parts.push(`${belowThousand(crore)} crore`);
  if (lakh) parts.push(`${belowThousand(lakh)} lakh`);
  if (thousand) parts.push(`${belowThousand(thousand)} thousand`);
  if (rest) parts.push(belowThousand(rest));
  return parts.join(" ");
}
