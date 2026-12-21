import { describe, expect, it } from "vitest";

import { blockSchema, bookingAmountsSchema, daysBetween, importedBookingSchema, manualBookingSchema } from "./bookings";

const PROPERTY = "00000000-0000-4000-8000-000000000101";

const manual = {
  propertyId: PROPERTY,
  source: "manual",
  checkIn: "2027-01-06",
  checkOut: "2027-01-10",
  guestFirstName: "Liam",
  guests: "5",
  notes: "",
};

describe("manualBookingSchema", () => {
  it("accepts a stay and tidies optional fields", () => {
    expect(manualBookingSchema.parse({ ...manual, guestFirstName: " ", guests: "" })).toMatchObject({
      guestFirstName: null,
      guests: null,
      notes: null,
    });
  });

  it("needs check-out after check-in and at most 90 nights", () => {
    expect(manualBookingSchema.safeParse({ ...manual, checkOut: "2027-01-06" }).success).toBe(false);
    expect(manualBookingSchema.safeParse({ ...manual, checkOut: "2027-04-06" }).success).toBe(true);
    expect(manualBookingSchema.safeParse({ ...manual, checkOut: "2027-04-07" }).success).toBe(false);
  });

  it("refuses odd names, guest counts and sources", () => {
    expect(manualBookingSchema.safeParse({ ...manual, guestFirstName: "021 555 1234" }).success).toBe(false);
    expect(manualBookingSchema.safeParse({ ...manual, guests: "0" }).success).toBe(false);
    expect(manualBookingSchema.safeParse({ ...manual, source: "booking.com" }).success).toBe(false);
    expect(manualBookingSchema.safeParse({ ...manual, checkIn: "06/01/2027" }).success).toBe(false);
  });
});

describe("importedBookingSchema", () => {
  it("edits only the name, guests and note", () => {
    expect(importedBookingSchema.parse({ guestFirstName: "Mei", guests: "2", notes: "Late arrival" })).toEqual({
      guestFirstName: "Mei",
      guests: 2,
      notes: "Late arrival",
    });
  });
});

describe("bookingAmountsSchema", () => {
  const amounts = {
    gross: "1380",
    grossGst: "",
    channelFee: "41.40",
    channelFeeGst: "",
    cleaningFee: "120",
    cleaningFeeGst: "",
    adminNotes: "",
  };

  it("stores GST-inclusive cents with the GST part worked out", () => {
    expect(bookingAmountsSchema.parse(amounts)).toEqual({
      grossCents: 138000,
      grossGstCents: 18000,
      channelFeeCents: 4140,
      channelFeeGstCents: 540,
      cleaningFeeCents: 12000,
      cleaningFeeGstCents: 1565,
      adminNotes: null,
    });
  });

  it("uses a typed GST figure instead, when given", () => {
    expect(bookingAmountsSchema.parse({ ...amounts, channelFeeGst: "5" }).channelFeeGstCents).toBe(500);
  });

  it("allows zero but needs every amount, and GST no larger than its amount", () => {
    expect(bookingAmountsSchema.parse({ ...amounts, channelFee: "0" }).channelFeeGstCents).toBe(0);
    expect(bookingAmountsSchema.safeParse({ ...amounts, gross: "" }).success).toBe(false);
    expect(bookingAmountsSchema.safeParse({ ...amounts, cleaningFeeGst: "200" }).success).toBe(false);
    expect(bookingAmountsSchema.safeParse({ ...amounts, gross: "-5" }).success).toBe(false);
  });
});

describe("blockSchema", () => {
  const block = { propertyId: PROPERTY, reason: "owner_stay", startsOn: "2026-12-24", endsOn: "2027-01-02", note: "" };

  it("accepts an owner stay", () => {
    expect(blockSchema.parse(block)).toMatchObject({ reason: "owner_stay", note: null });
  });

  it("refuses imported-only reasons and back-to-front dates", () => {
    expect(blockSchema.safeParse({ ...block, reason: "channel_unavailable" }).success).toBe(false);
    expect(blockSchema.safeParse({ ...block, endsOn: "2026-12-24" }).success).toBe(false);
  });
});

describe("daysBetween", () => {
  it("counts nights across a daylight-saving change", () => {
    // NZ daylight saving ends on 4 April 2027; calendar dates are unaffected.
    expect(daysBetween("2027-04-03", "2027-04-06")).toBe(3);
  });
});
