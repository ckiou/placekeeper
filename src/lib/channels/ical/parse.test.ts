import { describe, expect, it } from "vitest";

import { FeedError } from "../types";
import { addDays, firstNameFromSummary, parseIcal } from "./parse";

// Shaped like Airbnb's export: all-day dates, "Reserved" with no name, a DESCRIPTION with
// a reservation link and the last digits of the guest's phone, and "Not available" blocks.
const AIRBNB = [
  "BEGIN:VCALENDAR",
  "PRODID:-//Airbnb Inc//Hosting Calendar 1.0//EN",
  "CALSCALE:GREGORIAN",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20270106",
  "DTSTART;VALUE=DATE:20270103",
  "UID:1418fb94e984-4d4f8b1a1b4c5e0a6b3d1e2f@airbnb.com",
  "DESCRIPTION:Reservation URL: https://www.airbnb.co.nz/hosting/reservations/details/HMABC123\\nPhone Num",
  " ber (Last 4 Digits): 4321",
  "SUMMARY:Reserved",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20270120",
  "DTSTART;VALUE=DATE:20270115",
  "UID:2a7c-blocked@airbnb.com",
  "SUMMARY:Airbnb (Not available)",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

// Shaped like a Vrbo/Bookabach export: a name in the summary, a folded long UID line.
const BOOKABACH = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "PRODID:-//HomeAway.com, Inc.//EN",
  "BEGIN:VEVENT",
  "UID:12345678-abcd-",
  " 4321@vrbo.com",
  "DTSTAMP:20261220T010203Z",
  "DTSTART;VALUE=DATE:20270210",
  "DTEND;VALUE=DATE:20270214",
  "SUMMARY:Reserved - Jane Smith",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:blocked-1@vrbo.com",
  "DTSTART;VALUE=DATE:20270301",
  "DTEND;VALUE=DATE:20270302",
  "SUMMARY:Blocked",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:cancelled-1@vrbo.com",
  "DTSTART;VALUE=DATE:20270401",
  "DTEND;VALUE=DATE:20270405",
  "STATUS:CANCELLED",
  "SUMMARY:Reserved - Old Booking",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\n");

describe("parseIcal", () => {
  it("reads Airbnb-style stays and blocked dates", () => {
    expect(parseIcal(AIRBNB)).toEqual([
      {
        uid: "1418fb94e984-4d4f8b1a1b4c5e0a6b3d1e2f@airbnb.com",
        kind: "stay",
        checkIn: "2027-01-03",
        checkOut: "2027-01-06",
        guestFirstName: null,
        guests: null,
      },
      {
        uid: "2a7c-blocked@airbnb.com",
        kind: "unavailable",
        checkIn: "2027-01-15",
        checkOut: "2027-01-20",
        guestFirstName: null,
        guests: null,
      },
    ]);
  });

  it("never keeps the description (guest phone digits, reservation links)", () => {
    const text = JSON.stringify(parseIcal(AIRBNB));
    expect(text).not.toContain("4321");
    expect(text).not.toContain("HMABC123");
  });

  it("reads Bookabach-style events: folded lines, first name only, cancelled events skipped", () => {
    const events = parseIcal(BOOKABACH);
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({
      uid: "12345678-abcd-4321@vrbo.com",
      kind: "stay",
      checkIn: "2027-02-10",
      checkOut: "2027-02-14",
      guestFirstName: "Jane",
    });
    expect(events[1]).toMatchObject({ uid: "blocked-1@vrbo.com", kind: "unavailable" });
  });

  it("converts UTC date-times to the New Zealand date", () => {
    const ics = [
      "BEGIN:VCALENDAR",
      "BEGIN:VEVENT",
      "UID:utc-1",
      // 11:00 UTC on 2 Jan is 00:00 on 3 Jan in NZ summer time.
      "DTSTART:20270102T110000Z",
      "DTEND:20270104T220000Z",
      "SUMMARY:Reserved",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "UID:local-1",
      "DTSTART;TZID=Pacific/Auckland:20270110T150000",
      "DTEND;TZID=Pacific/Auckland:20270112T100000",
      "SUMMARY:Reserved",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const [utc, local] = parseIcal(ics);
    expect(utc).toMatchObject({ checkIn: "2027-01-03", checkOut: "2027-01-05" });
    expect(local).toMatchObject({ checkIn: "2027-01-10", checkOut: "2027-01-12" });
  });

  it("skips events without dates or ending before they start, and gives one-day events an end", () => {
    const ics = [
      "BEGIN:VCALENDAR",
      "BEGIN:VEVENT",
      "UID:no-start",
      "SUMMARY:Reserved",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "UID:backwards",
      "DTSTART;VALUE=DATE:20270105",
      "DTEND;VALUE=DATE:20270103",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "UID:one-day",
      "DTSTART;VALUE=DATE:20270107",
      "SUMMARY:Not available",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\n");
    expect(parseIcal(ics)).toEqual([
      { uid: "one-day", kind: "unavailable", checkIn: "2027-01-07", checkOut: "2027-01-08", guestFirstName: null, guests: null },
    ]);
  });

  it("keeps the last copy of a repeated UID", () => {
    const ev = (end: string) =>
      ["BEGIN:VEVENT", "UID:same", "DTSTART;VALUE=DATE:20270101", `DTEND;VALUE=DATE:${end}`, "END:VEVENT"];
    const ics = ["BEGIN:VCALENDAR", ...ev("20270103"), ...ev("20270104"), "END:VCALENDAR"].join("\n");
    expect(parseIcal(ics)).toEqual([expect.objectContaining({ uid: "same", checkOut: "2027-01-04" })]);
  });

  it("rejects anything that isn't a calendar", () => {
    expect(() => parseIcal("<!doctype html><html>Log in</html>")).toThrow(FeedError);
    try {
      parseIcal("");
    } catch (error) {
      expect((error as FeedError).code).toBe("not_ical");
    }
  });

  it("accepts an empty calendar", () => {
    expect(parseIcal("BEGIN:VCALENDAR\nVERSION:2.0\nEND:VCALENDAR")).toEqual([]);
  });
});

describe("firstNameFromSummary", () => {
  it("keeps only a plausible first name", () => {
    expect(firstNameFromSummary("Reserved - Jane Smith")).toBe("Jane");
    expect(firstNameFromSummary("Reserved – Ngaio")).toBe("Ngaio");
    expect(firstNameFromSummary("Reserved")).toBeNull();
    expect(firstNameFromSummary("Reserved - 021 555 1234")).toBeNull();
    expect(firstNameFromSummary("Reserved - jane@example.com")).toBeNull();
  });
});

describe("addDays", () => {
  it("crosses month and year ends", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });
});
