/**
 * A small iCal (RFC 5545) reader for booking-site calendar exports. It reads only what we
 * need from each VEVENT: UID, DTSTART, DTEND, SUMMARY and STATUS.
 *
 * DESCRIPTION is deliberately never read: Airbnb puts part of the guest's phone number and
 * a reservation link there, and we store no guest details beyond a first name.
 */
import { todayInNZ } from "@/lib/format";

import { FeedError, type ChannelEvent } from "../types";

const MAX_EVENTS = 2000;

type Property = { name: string; params: Record<string, string>; value: string };

/** Joins folded lines (a line starting with a space or tab continues the previous one). */
function unfold(text: string): string[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  for (const line of lines) {
    if ((line.startsWith(" ") || line.startsWith("\t")) && out.length > 0) {
      out[out.length - 1] += line.slice(1);
    } else if (line.length > 0) {
      out.push(line);
    }
  }
  return out;
}

/** "DTSTART;VALUE=DATE:20261203" → { name, params, value }. Colons inside quoted params are skipped. */
function parseLine(line: string): Property | null {
  let inQuotes = false;
  let colon = -1;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (ch === ":" && !inQuotes) {
      colon = i;
      break;
    }
  }
  if (colon < 1) return null;
  const [rawName, ...rawParams] = line.slice(0, colon).split(";");
  const params: Record<string, string> = {};
  for (const p of rawParams) {
    const eq = p.indexOf("=");
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, "");
  }
  return { name: rawName.toUpperCase(), params, value: line.slice(colon + 1) };
}

function unescapeText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_, c: string) => (c === "n" || c === "N" ? " " : c)).trim();
}

/** Adds days to a YYYY-MM-DD date. */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * An iCal date or date-time as a Pacific/Auckland calendar date.
 * All-day dates (VALUE=DATE, 8 digits) are used as they are. UTC date-times (ending Z) are
 * converted to NZ time. Date-times with a TZID, or floating ones, are already local: their
 * date part is used.
 */
export function toNzDate(prop: Property): string | null {
  const v = prop.value.trim();
  const date = /^(\d{4})(\d{2})(\d{2})/.exec(v);
  if (!date) return null;
  const iso = `${date[1]}-${date[2]}-${date[3]}`;
  if (Number.isNaN(Date.parse(`${iso}T00:00:00Z`))) return null;
  const utc = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(v);
  if (utc && !prop.params.TZID) {
    const instant = new Date(Date.UTC(+utc[1], +utc[2] - 1, +utc[3], +utc[4], +utc[5], +utc[6]));
    return todayInNZ(instant);
  }
  return iso;
}

const UNAVAILABLE = /not available|unavailable|blocked|closed|owner (?:stay|block)/i;
const NAME = /^[\p{L}][\p{L}'’-]{0,29}$/u;

/** "Reserved - Jane Smith" → "Jane". Airbnb's plain "Reserved" gives no name. */
export function firstNameFromSummary(summary: string): string | null {
  const match = /^(?:reserved|booked|reservation)\s*[-–—:]\s*(.+)$/i.exec(summary.trim());
  if (!match) return null;
  const first = match[1].trim().split(/\s+/)[0] ?? "";
  return NAME.test(first) ? first : null;
}

function toEvent(props: Property[]): ChannelEvent | null {
  const get = (name: string) => props.find((p) => p.name === name);
  if ((get("STATUS")?.value ?? "").toUpperCase() === "CANCELLED") return null;

  const start = get("DTSTART");
  if (!start) return null;
  const checkIn = toNzDate(start);
  if (!checkIn) return null;

  const end = get("DTEND");
  let checkOut = end ? toNzDate(end) : null;
  // An all-day event with no end lasts one day.
  if (!end && /^\d{8}$/.test(start.value.trim())) checkOut = addDays(checkIn, 1);
  if (!checkOut || checkOut <= checkIn) return null;

  const summary = unescapeText(get("SUMMARY")?.value ?? "");
  const uid = unescapeText(get("UID")?.value ?? "").slice(0, 255) || `${checkIn}/${checkOut}`;
  const unavailable = UNAVAILABLE.test(summary);
  return {
    uid,
    kind: unavailable ? "unavailable" : "stay",
    checkIn,
    checkOut,
    guestFirstName: unavailable ? null : firstNameFromSummary(summary),
    guests: null,
  };
}

/** Reads the stays and blocked periods from an iCal file. Throws FeedError("not_ical"). */
export function parseIcal(text: string): ChannelEvent[] {
  const lines = unfold(text);
  if (!lines.some((l) => l.toUpperCase() === "BEGIN:VCALENDAR")) throw new FeedError("not_ical");

  const byUid = new Map<string, ChannelEvent>();
  let current: Property[] | null = null;
  for (const line of lines) {
    const upper = line.toUpperCase();
    if (upper === "BEGIN:VEVENT") {
      current = [];
    } else if (upper === "END:VEVENT") {
      const event = current ? toEvent(current) : null;
      if (event) byUid.set(event.uid, event);
      current = null;
      if (byUid.size >= MAX_EVENTS) break;
    } else if (current) {
      const prop = parseLine(line);
      // Only these properties are kept in memory at all.
      if (prop && ["UID", "DTSTART", "DTEND", "SUMMARY", "STATUS"].includes(prop.name)) current.push(prop);
    }
  }
  return [...byUid.values()];
}
