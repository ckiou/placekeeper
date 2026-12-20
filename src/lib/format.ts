/**
 * NZ formatting: NZD, DD/MM/YYYY, and business dates in Pacific/Auckland.
 * Money is always integer cents.
 */

export const BUSINESS_TIME_ZONE = "Pacific/Auckland";

const nzd = new Intl.NumberFormat("en-NZ", { style: "currency", currency: "NZD" });

/** 123456 → "$1,234.56". */
export function formatNZD(cents: number): string {
  if (!Number.isInteger(cents)) throw new Error("Money must be integer cents");
  return nzd.format(cents / 100);
}

/** Today's date in Pacific/Auckland as YYYY-MM-DD (a business date, not a timestamp). */
export function todayInNZ(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function parseDate(isoDate: string): [number, number, number] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) throw new Error(`Expected a YYYY-MM-DD date, got "${isoDate}"`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** "2026-12-20" → "20/12/2026". */
export function formatDateNZ(isoDate: string): string {
  const [y, m, d] = parseDate(isoDate);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
}

/** "2026-12-20" → "Sun, 20 Dec" (for compact lists; the date is a calendar date, no time zone shift). */
export function formatShortDateNZ(isoDate: string): string {
  const [y, m, d] = parseDate(isoDate);
  return new Intl.DateTimeFormat("en-NZ", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Check-in and check-out as "20/12/2026 – 23/12/2026". */
export function formatStay(checkIn: string, checkOut: string): string {
  return `${formatDateNZ(checkIn)} – ${formatDateNZ(checkOut)}`;
}

const sourceLabels: Record<string, string> = {
  airbnb: "Airbnb",
  bookabach: "Bookabach",
  trademe: "Trade Me",
  direct: "Direct",
  manual: "Manual",
  other: "Other",
};

export function formatSource(source: string): string {
  return sourceLabels[source] ?? source;
}
