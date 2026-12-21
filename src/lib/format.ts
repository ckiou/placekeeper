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

/** The wall-clock parts of an instant in Pacific/Auckland. */
function nzParts(ms: number) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(ms));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { y: get("year"), m: get("month"), d: get("day"), h: get("hour"), min: get("minute") };
}

/** Pacific/Auckland's offset from UTC (in ms) at an instant: +13h in summer, +12h in winter. */
function nzOffsetMs(ms: number): number {
  const p = nzParts(ms);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min) - Math.floor(ms / 60000) * 60000;
}

/**
 * A date and time typed in NZ ("2026-12-24T09:00", as a datetime-local input gives it)
 * to an ISO timestamp, whatever the browser's own time zone. Null if not valid.
 */
export function nzLocalToIso(local: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!match) return null;
  const [y, m, d, h, min] = match.slice(1).map(Number);
  const asUtc = Date.UTC(y, m - 1, d, h, min);
  // Two passes settle the offset next to a daylight-saving change.
  let ms = asUtc - nzOffsetMs(asUtc);
  ms = asUtc - nzOffsetMs(ms);
  return new Date(ms).toISOString();
}

/** An ISO timestamp to "YYYY-MM-DDTHH:mm" in NZ time, for a datetime-local input. */
export function isoToNzLocal(iso: string): string {
  const p = nzParts(new Date(iso).getTime());
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.y}-${pad(p.m)}-${pad(p.d)}T${pad(p.h)}:${pad(p.min)}`;
}

/** An ISO timestamp as a NZ business date, "20/12/2026". */
export function formatTimestampDateNZ(iso: string): string {
  const p = nzParts(new Date(iso).getTime());
  return formatDateNZ(`${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`);
}

/** An ISO timestamp as NZ date and time, "21/12/2026, 9:05 am". */
export function formatTimestampNZ(iso: string): string {
  const p = nzParts(new Date(iso).getTime());
  const date = formatDateNZ(`${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`);
  const hour12 = p.h % 12 === 0 ? 12 : p.h % 12;
  return `${date}, ${hour12}:${String(p.min).padStart(2, "0")} ${p.h < 12 ? "am" : "pm"}`;
}
