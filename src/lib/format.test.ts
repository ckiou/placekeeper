import { describe, expect, it } from "vitest";

import {
  formatDateNZ,
  formatNZD,
  formatShortDateNZ,
  formatStay,
  formatTimestampDateNZ,
  formatTimestampNZ,
  isoToNzLocal,
  nzLocalToIso,
  todayInNZ,
} from "./format";

describe("formatNZD", () => {
  it("formats integer cents as NZ dollars", () => {
    expect(formatNZD(123456)).toBe("$1,234.56");
    expect(formatNZD(5)).toBe("$0.05");
    expect(formatNZD(0)).toBe("$0.00");
  });

  it("refuses fractions of a cent", () => {
    expect(() => formatNZD(10.5)).toThrow();
  });
});

describe("dates", () => {
  it("formats as DD/MM/YYYY", () => {
    expect(formatDateNZ("2026-12-05")).toBe("05/12/2026");
    expect(formatStay("2026-12-30", "2027-01-02")).toBe("30/12/2026 – 02/01/2027");
  });

  it("rejects anything that isn't a calendar date", () => {
    expect(() => formatDateNZ("05/12/2026")).toThrow();
  });

  it("gives a short label without shifting the day", () => {
    expect(formatShortDateNZ("2026-12-20")).toBe("Sun, 20 Dec");
  });

  it("uses the Auckland calendar day for 'today'", () => {
    // 11:30 UTC on 19 Dec is 00:30 on 20 Dec in Auckland (NZDT, UTC+13).
    expect(todayInNZ(new Date("2026-12-19T11:30:00Z"))).toBe("2026-12-20");
    // 10:30 UTC on 19 Dec is still 23:30 on 19 Dec in Auckland.
    expect(todayInNZ(new Date("2026-12-19T10:30:00Z"))).toBe("2026-12-19");
    // Winter (NZST, UTC+12).
    expect(todayInNZ(new Date("2026-06-30T12:30:00Z"))).toBe("2026-07-01");
  });
});

describe("NZ date and time for publish dates", () => {
  it("reads a typed NZ time in summer (NZDT, +13) and winter (NZST, +12)", () => {
    expect(nzLocalToIso("2026-12-24T09:00")).toBe("2026-12-23T20:00:00.000Z");
    expect(nzLocalToIso("2026-07-01T09:00")).toBe("2026-06-30T21:00:00.000Z");
  });

  it("handles the day daylight saving ends (5 April 2026, 3am becomes 2am)", () => {
    expect(nzLocalToIso("2026-04-05T12:00")).toBe("2026-04-05T00:00:00.000Z");
  });

  it("rejects anything that isn't a date and time", () => {
    expect(nzLocalToIso("")).toBeNull();
    expect(nzLocalToIso("24/12/2026 9am")).toBeNull();
  });

  it("round-trips back to the input's format", () => {
    expect(isoToNzLocal("2026-12-23T20:00:00.000Z")).toBe("2026-12-24T09:00");
    expect(isoToNzLocal(nzLocalToIso("2027-03-01T17:45")!)).toBe("2027-03-01T17:45");
  });

  it("shows a timestamp as the NZ business date", () => {
    // 11.30am UTC on 19 December is 12.30am on 20 December in Auckland.
    expect(formatTimestampDateNZ("2026-12-19T11:30:00Z")).toBe("20/12/2026");
  });

  it("shows a timestamp as NZ date and time, with am and pm", () => {
    expect(formatTimestampNZ("2026-12-20T20:05:00Z")).toBe("21/12/2026, 9:05 am");
    expect(formatTimestampNZ("2026-12-20T23:30:00Z")).toBe("21/12/2026, 12:30 pm");
    expect(formatTimestampNZ("2026-07-01T12:00:00Z")).toBe("02/07/2026, 12:00 am");
  });
});
