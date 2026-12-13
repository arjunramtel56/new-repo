// Store UTC. Show Asia/Kathmandu (UTC+5:45).
export const TIME_ZONE = "Asia/Kathmandu";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const dateOnly = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "—";
  return dateTime.format(new Date(value));
}

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  return dateOnly.format(new Date(value));
}

// Input value for <input type="date"> in Kathmandu time.
export function toDateInput(value: Date | string | null | undefined): string {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
  return parts;
}

// Nepali fiscal year label, e.g. "2082". Shrawan 1 is about 16 July.
export function nepaliFiscalYear(date = new Date()): string {
  const ktm = new Date(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date),
  );
  const year = ktm.getFullYear();
  const month = ktm.getMonth() + 1;
  const day = ktm.getDate();
  const inNewFiscalYear = month > 7 || (month === 7 && day >= 16);
  return String(inNewFiscalYear ? year + 57 : year + 56);
}
