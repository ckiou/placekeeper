import { describe, expect, it } from "vitest";

import { DEFAULT_GST_RATES } from "@/lib/gst";

import {
  adjustmentGst,
  buildStatement,
  percentOf,
  previousMonth,
  statementNumber,
  totalsOf,
  type StatementBooking,
  type StatementSettings,
} from "./calculate";

const notRegistered: StatementSettings = { ...DEFAULT_GST_RATES, businessGstRegistered: false };
const registered: StatementSettings = { ...DEFAULT_GST_RATES, businessGstRegistered: true };

// $1,150 paid by the guest (incl. $150 GST), $172.50 Airbnb fee (incl. $22.50 GST),
// $120 cleaning (incl. $15.65 GST), 18% management fee.
const stay = (over: Partial<StatementBooking> = {}): StatementBooking => ({
  bookingId: "b1",
  propertyId: "p1",
  propertyName: "Acacia Bay Lakefront",
  checkIn: "2027-01-06",
  checkOut: "2027-01-10",
  guest: "Liam",
  channel: "Airbnb",
  amounts: {
    grossCents: 115000,
    grossGstCents: 15000,
    channelFeeCents: 17250,
    channelFeeGstCents: 2250,
    cleaningFeeCents: 12000,
    cleaningFeeGstCents: 1565,
  },
  shareBps: 10000,
  managementFeeBps: 1800,
  ...over,
});

const amounts = (s: ReturnType<typeof buildStatement>) =>
  s.lines.map((l) => [l.lineType, l.amountCents, l.gstCents] as const);

describe("buildStatement", () => {
  it("an owner who isn't GST-registered: income excl. GST plus the flat-rate credit", () => {
    const s = buildStatement({ bookings: [stay()], adjustments: [], ownerGstRegistered: false, settings: notRegistered });
    expect(amounts(s)).toEqual([
      ["booking_income", 100000, 0],
      ["flat_rate_credit", 8500, 0], // 8.5% of $1,000
      ["channel_fee", -17250, -2250],
      ["cleaning", -12000, -1565],
      // 18% of the rent after fees, excl. GST: 1000 − 150 − 104.35 = $745.65 → $134.22
      ["management_fee", -13422, 0],
    ]);
    expect(s.totals.netPayoutCents).toBe(65828);
    expect(s.lines[4].description).toBe("Management fee (18%)");
    expect(s.lines[1].description).toBe("Flat-rate credit (8.5%)");
  });

  it("a GST-registered owner gets the GST on the stay instead of the credit", () => {
    const s = buildStatement({ bookings: [stay()], adjustments: [], ownerGstRegistered: true, settings: notRegistered });
    expect(amounts(s).slice(0, 2)).toEqual([
      ["booking_income", 100000, 0],
      ["booking_income", 15000, 15000],
    ]);
    expect(s.lines.some((l) => l.lineType === "flat_rate_credit")).toBe(false);
    expect(s.totals.netPayoutCents).toBe(72328);
    expect(s.totals.grossCents).toBe(115000);
  });

  it("adds GST to the management fee once PlaceKeeper is registered", () => {
    const s = buildStatement({ bookings: [stay()], adjustments: [], ownerGstRegistered: false, settings: registered });
    const fee = s.lines.find((l) => l.lineType === "management_fee")!;
    expect([fee.amountCents, fee.gstCents]).toEqual([-15435, -2013]);
    expect(fee.description).toBe("Management fee (18% + GST)");
  });

  it("gives a 60% co-owner 60% of each line, rounded per line", () => {
    const s = buildStatement({
      bookings: [stay({ shareBps: 6000 })],
      adjustments: [],
      ownerGstRegistered: false,
      settings: notRegistered,
    });
    expect(amounts(s)).toEqual([
      ["booking_income", 60000, 0],
      ["flat_rate_credit", 5100, 0],
      ["channel_fee", -10350, -1350],
      ["cleaning", -7200, -939],
      ["management_fee", -8053, 0],
    ]);
    expect(s.totals.netPayoutCents).toBe(39497);
  });

  it("leaves out a zero channel fee and lists bookings missing amounts", () => {
    const direct = stay({
      bookingId: "b2",
      channel: "Direct",
      amounts: { ...stay().amounts!, channelFeeCents: 0, channelFeeGstCents: 0 },
    });
    const missing = stay({ bookingId: "b3", amounts: null });
    const s = buildStatement({ bookings: [direct, missing], adjustments: [], ownerGstRegistered: false, settings: notRegistered });
    expect(s.lines.some((l) => l.lineType === "channel_fee")).toBe(false);
    expect(s.missingAmounts.map((b) => b.bookingId)).toEqual(["b3"]);
    expect(s.totals.stays).toBe(1);
  });

  it("flags properties with no management fee set and charges none", () => {
    const s = buildStatement({
      bookings: [stay({ managementFeeBps: null })],
      adjustments: [],
      ownerGstRegistered: false,
      settings: notRegistered,
    });
    expect(s.missingFee).toEqual(["Acacia Bay Lakefront"]);
    expect(s.lines.some((l) => l.lineType === "management_fee")).toBe(false);
  });

  it("includes adjustments, plus or minus", () => {
    const s = buildStatement({
      bookings: [stay()],
      adjustments: [
        { propertyId: "p1", propertyName: "Acacia Bay Lakefront", description: "Plumber", amountCents: -23000, gstCents: -3000 },
        { propertyId: "p1", propertyName: "Acacia Bay Lakefront", description: "Refund of bond", amountCents: 5000, gstCents: 0 },
      ],
      ownerGstRegistered: false,
      settings: notRegistered,
    });
    expect(s.totals.adjustmentsCents).toBe(-18000);
    expect(s.totals.netPayoutCents).toBe(65828 - 18000);
    expect(s.lines.at(-1)).toMatchObject({ lineType: "adjustment", isManual: true, bookingId: null });
  });

  it("orders lines by property, then check-out", () => {
    const s = buildStatement({
      bookings: [
        stay({ bookingId: "late", checkOut: "2027-01-28", checkIn: "2027-01-25" }),
        stay({ bookingId: "other", propertyName: "Kinloch Family Bach", propertyId: "p2" }),
        stay({ bookingId: "early" }),
      ],
      adjustments: [],
      ownerGstRegistered: false,
      settings: notRegistered,
    });
    expect([...new Set(s.lines.map((l) => l.bookingId))]).toEqual(["early", "late", "other"]);
    expect(s.lines.map((l) => l.sortOrder)).toEqual(s.lines.map((_, i) => i));
  });

  it("totals add up from the stored lines (a statement is reproducible)", () => {
    const s = buildStatement({
      bookings: [stay(), stay({ bookingId: "b2", shareBps: 3333 })],
      adjustments: [{ propertyId: "p1", propertyName: "A", description: "x", amountCents: -999, gstCents: -130 }],
      ownerGstRegistered: true,
      settings: registered,
    });
    const stored = JSON.parse(JSON.stringify(s.lines));
    expect(totalsOf(stored)).toEqual(s.totals);
    const t = s.totals;
    expect(
      t.grossCents + t.channelFeesCents + t.cleaningCents + t.managementFeeCents + t.flatRateCreditCents + t.adjustmentsCents,
    ).toBe(t.netPayoutCents);
  });
});

describe("helpers", () => {
  it("percentOf rounds halves away from zero", () => {
    expect(percentOf(74565, 1800)).toBe(13422);
    expect(percentOf(-5, 5000)).toBe(-3);
    expect(percentOf(5, 5000)).toBe(3);
    expect(() => percentOf(1.5, 100)).toThrow();
  });

  it("adjustmentGst works out the GST inside a signed amount", () => {
    expect(adjustmentGst(-23000, DEFAULT_GST_RATES)).toBe(-3000);
    expect(adjustmentGst(11500, DEFAULT_GST_RATES)).toBe(1500);
    expect(adjustmentGst(0, DEFAULT_GST_RATES)).toBe(0);
  });

  it("numbers statements", () => {
    expect(statementNumber("2027-01", 3)).toBe("PK-2027-01-0003");
    expect(() => statementNumber("2027-1", 3)).toThrow();
  });

  it("previousMonth crosses the year", () => {
    expect(previousMonth("2027-01-01")).toBe("2026-12");
    expect(previousMonth("2027-03-31")).toBe("2027-02");
  });
});
