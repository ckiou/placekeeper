/**
 * Calendar date maths for the admin timeline and the owner's month view. All values are
 * YYYY-MM-DD calendar dates (Pacific/Auckland business dates), so no time zone shifts:
 * arithmetic is done on UTC midnights.
 */

const DAY_MS = 86_400_000;

const toUtc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toUtc(value)) && fromUtc(toUtc(value)) === value;
}

export function isMonth(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function addDays(iso: string, days: number): string {
  return fromUtc(toUtc(iso) + days * DAY_MS);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

/** Monday of the week containing the date (NZ weeks start on Monday). */
export function weekStart(iso: string): string {
  const weekday = new Date(toUtc(iso)).getUTCDay(); // 0 = Sunday
  return addDays(iso, -((weekday + 6) % 7));
}

/** `count` consecutive dates from `from`. */
export function dateRange(from: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(from, i));
}

/** "2027-01" → "2027-02" (or back with -1). */
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export function monthStart(month: string): string {
  return `${month}-01`;
}

/** The first day after the month. */
export function monthEnd(month: string): string {
  return monthStart(addMonths(month, 1));
}

/**
 * The weeks of a month for a Monday-first grid. Days outside the month are null, so the
 * grid has whole weeks.
 */
export function monthWeeks(month: string): (string | null)[][] {
  const first = monthStart(month);
  const days = daysBetween(first, monthEnd(month));
  const lead = daysBetween(weekStart(first), first);
  const cells: (string | null)[] = [...Array(lead).fill(null), ...dateRange(first, days)];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** Half-open periods [start, end) overlap. */
export function overlaps(a: { start: string; end: string }, b: { start: string; end: string }): boolean {
  return a.start < b.end && b.start < a.end;
}

/** Nights of a stay that fall within [from, to). */
export function nightsWithin(checkIn: string, checkOut: string, from: string, to: string): number {
  const start = checkIn > from ? checkIn : from;
  const end = checkOut < to ? checkOut : to;
  return Math.max(0, daysBetween(start, end));
}

/** Is the night starting on `date` inside [start, end)? */
export function covers(period: { start: string; end: string }, date: string): boolean {
  return period.start <= date && date < period.end;
}

/**
 * Ids of periods that overlap another period at the same property: stays with stays or
 * blocks. Overlaps are flagged, never prevented, because two channels may both have
 * accepted a booking.
 */
export function findClashes(periods: { id: string; propertyId: string; start: string; end: string }[]): Set<string> {
  const clashes = new Set<string>();
  const byProperty = new Map<string, typeof periods>();
  for (const p of periods) byProperty.set(p.propertyId, [...(byProperty.get(p.propertyId) ?? []), p]);
  for (const list of byProperty.values()) {
    const sorted = [...list].sort((a, b) => a.start.localeCompare(b.start));
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length && sorted[j].start < sorted[i].end; j++) {
        if (overlaps(sorted[i], sorted[j])) {
          clashes.add(sorted[i].id);
          clashes.add(sorted[j].id);
        }
      }
    }
  }
  return clashes;
}

/** "2027-01" → "January 2027". */
export function formatMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("en-NZ", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
}

/** "2027-01-06" → "Wednesday, 6 January 2027" (for screen-reader labels). */
export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat("en-NZ", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(toUtc(iso)));
}
