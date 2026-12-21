import { describe, expect, it } from "vitest";

import {
  DEFAULT_GST_RATES,
  exclusiveFromInclusive,
  flatRateCredit,
  gstFromInclusive,
  gstOnExclusive,
  splitInclusive,
} from "./gst";

describe("GST module", () => {
  it("uses 15% GST and an 8.5% flat-rate credit by default", () => {
    expect(DEFAULT_GST_RATES).toEqual({ gstRateBps: 1500, flatRateCreditBps: 850 });
  });

  it("takes the GST out of inclusive amounts (matches the seed's cleaning fees)", () => {
    expect(gstFromInclusive(12000)).toBe(1565);
    expect(gstFromInclusive(9500)).toBe(1239);
    expect(gstFromInclusive(8000)).toBe(1043);
    expect(gstFromInclusive(11000)).toBe(1435);
    expect(gstFromInclusive(6500)).toBe(848);
    expect(gstFromInclusive(11500)).toBe(1500);
    expect(gstFromInclusive(0)).toBe(0);
  });

  it("keeps exclusive + GST equal to the inclusive amount", () => {
    for (const cents of [1, 7, 99, 12000, 123457, 999999]) {
      expect(exclusiveFromInclusive(cents) + gstFromInclusive(cents)).toBe(cents);
    }
  });

  it("adds GST and works out the flat-rate credit on exclusive amounts", () => {
    expect(gstOnExclusive(10000)).toBe(1500);
    expect(gstOnExclusive(3)).toBe(0);
    expect(flatRateCredit(10000)).toBe(850);
    expect(flatRateCredit(10435)).toBe(887);
  });

  it("rounds half a cent up", () => {
    // 10 * 1500 / 11500 = 1.304 → 1; 23 cents → exactly 3.
    expect(gstFromInclusive(10)).toBe(1);
    expect(gstFromInclusive(23)).toBe(3);
    // 100 * 850 / 10000 = 8.5 → 9.
    expect(flatRateCredit(100)).toBe(9);
  });

  it("accepts other rates", () => {
    expect(gstFromInclusive(11250, { gstRateBps: 1250, flatRateCreditBps: 0 })).toBe(1250);
  });

  it("refuses non-integer, negative or out-of-range input", () => {
    expect(() => gstFromInclusive(10.5)).toThrow();
    expect(() => gstFromInclusive(-1)).toThrow();
    expect(() => gstFromInclusive(100, { gstRateBps: 20000, flatRateCreditBps: 0 })).toThrow();
  });

  it("splits an inclusive amount for storage", () => {
    expect(splitInclusive(12000)).toEqual({ totalCents: 12000, gstCents: 1565 });
  });
});
