/**
 * Turns a feed's events into changes to bookings and blocks. Pure, so every rule is unit
 * tested (reconcile.test.ts). sync.ts applies the result.
 *
 * Rules:
 *  - A stay not seen before becomes a new confirmed booking.
 *  - A known stay has its dates updated (and is confirmed again if it had been cancelled).
 *    A first name or guest count is filled in only when we have none, so admin edits stay.
 *    Amounts and notes live elsewhere and are never touched.
 *  - A stay that disappears from the feed is cancelled only if it hasn't started yet.
 *    Stays that have started or ended are left alone: channels drop old stays from their
 *    feeds, and that isn't a cancellation.
 *  - "Not available" periods become blocks; future ones are removed when they disappear.
 */
import type { ChannelEvent } from "./types";

export type StoredBooking = {
  id: string;
  externalUid: string;
  checkIn: string;
  checkOut: string;
  status: "confirmed" | "cancelled";
  guestFirstName: string | null;
  guests: number | null;
};

export type StoredBlock = { id: string; externalUid: string; startsOn: string; endsOn: string };

export type BookingUpdate = {
  id: string;
  checkIn: string;
  checkOut: string;
  status: "confirmed";
  guestFirstName?: string;
  guests?: number;
};

export type Changes = {
  addBookings: ChannelEvent[];
  updateBookings: BookingUpdate[];
  cancelBookings: string[];
  addBlocks: ChannelEvent[];
  updateBlocks: { id: string; startsOn: string; endsOn: string }[];
  deleteBlocks: string[];
};

export function reconcile(input: {
  events: ChannelEvent[];
  bookings: StoredBooking[];
  blocks: StoredBlock[];
  today: string;
}): Changes {
  const { events, bookings, blocks, today } = input;
  const changes: Changes = {
    addBookings: [],
    updateBookings: [],
    cancelBookings: [],
    addBlocks: [],
    updateBlocks: [],
    deleteBlocks: [],
  };

  const bookingByUid = new Map(bookings.map((b) => [b.externalUid, b]));
  const blockByUid = new Map(blocks.map((b) => [b.externalUid, b]));
  const stayUids = new Set<string>();
  const blockUids = new Set<string>();

  for (const event of events) {
    if (event.kind === "stay") {
      stayUids.add(event.uid);
      const stored = bookingByUid.get(event.uid);
      if (!stored) {
        changes.addBookings.push(event);
        continue;
      }
      const update: BookingUpdate = { id: stored.id, checkIn: event.checkIn, checkOut: event.checkOut, status: "confirmed" };
      if (!stored.guestFirstName && event.guestFirstName) update.guestFirstName = event.guestFirstName;
      if (stored.guests == null && event.guests != null) update.guests = event.guests;
      const changed =
        stored.checkIn !== event.checkIn ||
        stored.checkOut !== event.checkOut ||
        stored.status !== "confirmed" ||
        update.guestFirstName !== undefined ||
        update.guests !== undefined;
      if (changed) changes.updateBookings.push(update);
    } else {
      blockUids.add(event.uid);
      const stored = blockByUid.get(event.uid);
      if (!stored) changes.addBlocks.push(event);
      else if (stored.startsOn !== event.checkIn || stored.endsOn !== event.checkOut) {
        changes.updateBlocks.push({ id: stored.id, startsOn: event.checkIn, endsOn: event.checkOut });
      }
    }
  }

  for (const b of bookings) {
    if (!stayUids.has(b.externalUid) && b.status === "confirmed" && b.checkIn > today) {
      changes.cancelBookings.push(b.id);
    }
  }
  for (const b of blocks) {
    if (!blockUids.has(b.externalUid) && b.endsOn > today) changes.deleteBlocks.push(b.id);
  }
  return changes;
}

/**
 * An empty feed when we hold upcoming stays from it is suspicious (a channel hiccup could
 * otherwise cancel every booking). It's accepted only when it was also empty last time.
 */
export function shouldDistrustEmptyFeed(input: {
  events: ChannelEvent[];
  bookings: StoredBooking[];
  today: string;
  lastError: string | null;
}): boolean {
  if (input.events.length > 0) return false;
  const upcoming = input.bookings.some((b) => b.status === "confirmed" && b.checkIn > input.today);
  return upcoming && input.lastError !== "empty_feed";
}

export function countChanges(c: Changes) {
  return {
    added: c.addBookings.length,
    updated: c.updateBookings.length,
    cancelled: c.cancelBookings.length,
    blocks: c.addBlocks.length + c.updateBlocks.length + c.deleteBlocks.length,
  };
}
