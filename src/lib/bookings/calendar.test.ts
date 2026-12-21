import { describe, expect, it } from "vitest";

import {
  addMonths,
  covers,
  dateRange,
  findClashes,
  formatLongDate,
  formatMonth,
  isIsoDate,
  isMonth,
  monthEnd,
  monthWeeks,
  nightsWithin,
  weekStart,
} from "./calendar";

describe("calendar maths", () => {
  it("validates dates and months from the address bar", () => {
    expect(isIsoDate("2027-02-28")).toBe(true);
    expect(isIsoDate("2027-02-30")).toBe(false);
    expect(isIsoDate("27-02-01")).toBe(false);
    expect(isMonth("2027-12")).toBe(true);
    expect(isMonth("2027-13")).toBe(false);
  });

  it("starts weeks on Monday", () => {
    expect(weekStart("2026-12-21")).toBe("2026-12-21"); // a Monday
    expect(weekStart("2026-12-27")).toBe("2026-12-21"); // Sunday
    expect(weekStart("2027-01-01")).toBe("2026-12-28"); // Friday
  });

  it("moves across months and years", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(monthEnd("2027-02")).toBe("2027-03-01");
    expect(dateRange("2026-12-30", 4)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  });

  it("lays a month out in whole Monday-first weeks", () => {
    const weeks = monthWeeks("2027-02"); // 1 Feb 2027 is a Monday; 28 days
    expect(weeks).toHaveLength(4);
    expect(weeks[0][0]).toBe("2027-02-01");
    const march = monthWeeks("2027-03"); // starts Monday, 31 days → 5 weeks
    expect(march[4]).toEqual(["2027-03-29", "2027-03-30", "2027-03-31", null, null, null, null]);
    const jan = monthWeeks("2027-01"); // starts Friday
    expect(jan[0]).toEqual([null, null, null, null, "2027-01-01", "2027-01-02", "2027-01-03"]);
  });

  it("counts a stay's nights within a month", () => {
    expect(nightsWithin("2027-01-29", "2027-02-03", "2027-02-01", "2027-03-01")).toBe(2);
    expect(nightsWithin("2027-01-29", "2027-02-03", "2027-01-01", "2027-02-01")).toBe(3);
    expect(nightsWithin("2027-03-01", "2027-03-03", "2027-02-01", "2027-03-01")).toBe(0);
  });

  it("treats the check-out day as free", () => {
    const stay = { start: "2027-01-06", end: "2027-01-10" };
    expect(covers(stay, "2027-01-06")).toBe(true);
    expect(covers(stay, "2027-01-09")).toBe(true);
    expect(covers(stay, "2027-01-10")).toBe(false);
  });

  it("flags overlapping stays and blocks at the same property only", () => {
    const clashes = findClashes([
      { id: "a", propertyId: "p1", start: "2027-01-06", end: "2027-01-10" },
      { id: "b", propertyId: "p1", start: "2027-01-09", end: "2027-01-12" },
      { id: "c", propertyId: "p1", start: "2027-01-12", end: "2027-01-14" }, // starts on b's check-out: fine
      { id: "d", propertyId: "p2", start: "2027-01-06", end: "2027-01-10" },
    ]);
    expect([...clashes].sort()).toEqual(["a", "b"]);
  });

  it("formats months and dates in NZ English", () => {
    expect(formatMonth("2027-01")).toBe("January 2027");
    expect(formatLongDate("2027-01-06")).toBe("Wednesday, 6 January 2027");
  });
});
