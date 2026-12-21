import { describe, expect, it } from "vitest";

import { countChanges, reconcile, shouldDistrustEmptyFeed, type StoredBooking } from "./reconcile";
import type { ChannelEvent } from "./types";

const TODAY = "2027-01-10";

const stay = (uid: string, checkIn: string, checkOut: string, extra: Partial<ChannelEvent> = {}): ChannelEvent => ({
  uid,
  kind: "stay",
  checkIn,
  checkOut,
  guestFirstName: null,
  guests: null,
  ...extra,
});

const booking = (uid: string, checkIn: string, checkOut: string, extra: Partial<StoredBooking> = {}): StoredBooking => ({
  id: `id-${uid}`,
  externalUid: uid,
  checkIn,
  checkOut,
  status: "confirmed",
  guestFirstName: null,
  guests: null,
  ...extra,
});

describe("reconcile", () => {
  it("adds stays it hasn't seen", () => {
    const c = reconcile({ events: [stay("a", "2027-02-01", "2027-02-03")], bookings: [], blocks: [], today: TODAY });
    expect(c.addBookings.map((e) => e.uid)).toEqual(["a"]);
    expect(countChanges(c)).toEqual({ added: 1, updated: 0, cancelled: 0, blocks: 0 });
  });

  it("leaves unchanged stays alone", () => {
    const c = reconcile({
      events: [stay("a", "2027-02-01", "2027-02-03")],
      bookings: [booking("a", "2027-02-01", "2027-02-03")],
      blocks: [],
      today: TODAY,
    });
    expect(countChanges(c)).toEqual({ added: 0, updated: 0, cancelled: 0, blocks: 0 });
  });

  it("updates changed dates and confirms a stay that reappears", () => {
    const c = reconcile({
      events: [stay("a", "2027-02-02", "2027-02-05"), stay("b", "2027-03-01", "2027-03-03")],
      bookings: [booking("a", "2027-02-01", "2027-02-03"), booking("b", "2027-03-01", "2027-03-03", { status: "cancelled" })],
      blocks: [],
      today: TODAY,
    });
    expect(c.updateBookings).toEqual([
      { id: "id-a", checkIn: "2027-02-02", checkOut: "2027-02-05", status: "confirmed" },
      { id: "id-b", checkIn: "2027-03-01", checkOut: "2027-03-03", status: "confirmed" },
    ]);
  });

  it("fills in a first name or guest count only when none is stored", () => {
    const c = reconcile({
      events: [
        stay("a", "2027-02-01", "2027-02-03", { guestFirstName: "Jane", guests: 4 }),
        stay("b", "2027-02-10", "2027-02-12", { guestFirstName: "Jane", guests: 4 }),
      ],
      bookings: [
        booking("a", "2027-02-01", "2027-02-03"),
        booking("b", "2027-02-10", "2027-02-12", { guestFirstName: "Janet", guests: 3 }),
      ],
      blocks: [],
      today: TODAY,
    });
    expect(c.updateBookings).toEqual([
      { id: "id-a", checkIn: "2027-02-01", checkOut: "2027-02-03", status: "confirmed", guestFirstName: "Jane", guests: 4 },
    ]);
  });

  it("cancels a future stay that disappears, but never one that has started or ended", () => {
    const c = reconcile({
      events: [],
      bookings: [
        booking("future", "2027-02-01", "2027-02-03"),
        booking("in-progress", "2027-01-08", "2027-01-12"),
        booking("starts-today", TODAY, "2027-01-12"),
        booking("past", "2026-12-01", "2026-12-04"),
        booking("already-cancelled", "2027-03-01", "2027-03-02", { status: "cancelled" }),
      ],
      blocks: [],
      today: TODAY,
    });
    expect(c.cancelBookings).toEqual(["id-future"]);
  });

  it("adds, moves and removes blocked periods; past blocks stay", () => {
    const blocked = (uid: string, checkIn: string, checkOut: string): ChannelEvent => ({
      ...stay(uid, checkIn, checkOut),
      kind: "unavailable",
    });
    const c = reconcile({
      events: [blocked("new", "2027-02-01", "2027-02-03"), blocked("moved", "2027-03-02", "2027-03-04")],
      bookings: [],
      blocks: [
        { id: "b-moved", externalUid: "moved", startsOn: "2027-03-01", endsOn: "2027-03-04" },
        { id: "b-gone", externalUid: "gone", startsOn: "2027-04-01", endsOn: "2027-04-02" },
        { id: "b-past", externalUid: "past", startsOn: "2026-12-01", endsOn: "2026-12-02" },
      ],
      today: TODAY,
    });
    expect(c.addBlocks.map((e) => e.uid)).toEqual(["new"]);
    expect(c.updateBlocks).toEqual([{ id: "b-moved", startsOn: "2027-03-02", endsOn: "2027-03-04" }]);
    expect(c.deleteBlocks).toEqual(["b-gone"]);
    expect(c.addBookings).toEqual([]);
  });
});

describe("shouldDistrustEmptyFeed", () => {
  const upcoming = [booking("a", "2027-02-01", "2027-02-03")];

  it("distrusts an empty feed when upcoming stays are held, the first time", () => {
    expect(shouldDistrustEmptyFeed({ events: [], bookings: upcoming, today: TODAY, lastError: null })).toBe(true);
  });

  it("accepts it when it was empty last time too", () => {
    expect(shouldDistrustEmptyFeed({ events: [], bookings: upcoming, today: TODAY, lastError: "empty_feed" })).toBe(false);
  });

  it("accepts empty feeds with nothing upcoming, and any feed with events", () => {
    expect(
      shouldDistrustEmptyFeed({ events: [], bookings: [booking("p", "2026-12-01", "2026-12-03")], today: TODAY, lastError: null }),
    ).toBe(false);
    expect(
      shouldDistrustEmptyFeed({ events: [stay("x", "2027-05-01", "2027-05-02")], bookings: upcoming, today: TODAY, lastError: null }),
    ).toBe(false);
  });
});
