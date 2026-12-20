import { describe, expect, it } from "vitest";

import { formatDateNZ, formatNZD, formatShortDateNZ, formatStay, todayInNZ } from "./format";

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
