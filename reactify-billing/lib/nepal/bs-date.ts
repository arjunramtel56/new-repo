// Bikram Sambat dates. We store UTC in the database and show BS in Nepal.
import NepaliDate from "nepali-date-converter";

export type BsDate = { year: number; month: number; day: number; label: string };

const MONTHS_EN = [
  "Baisakh", "Jestha", "Ashadh", "Shrawan", "Bhadra", "Ashwin",
  "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra",
];

/** Convert a UTC date to Bikram Sambat. */
export function toBs(value: Date | string): BsDate {
  const date = new NepaliDate(new Date(value));
  const year = date.getYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return { year, month, day, label: `${day} ${MONTHS_EN[month - 1]} ${year}` };
}

/** BS date as YYYY-MM-DD. */
export function formatBs(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const bs = toBs(value);
  return `${bs.year}-${String(bs.month).padStart(2, "0")}-${String(bs.day).padStart(2, "0")}`;
}

/** Both dates in one string, for invoices and reports. */
export function formatBsAd(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const bs = toBs(value);
  const ad = new Date(value).toISOString().slice(0, 10);
  return `${bs.label} BS (${ad} AD)`;
}

/** AD date to Bikram Sambat date. */
export function fromAd(value: Date | string): Date {
  const bs = toBs(value);
  // The library takes a BS date and returns the matching AD date.
  const ad = new NepaliDate(bs.year, bs.month - 1, bs.day).toJsDate();
  return ad;
}

/** Nepali fiscal year runs from Shrawan 1 to Ashadh end. */
export function fiscalYearFromBs(bs: BsDate): string {
  const startYear = bs.month >= 4 ? bs.year : bs.year - 1;
  return String(startYear);
}

export function currentFiscalYearBs(date = new Date()): string {
  return fiscalYearFromBs(toBs(date));
}
