/**
 * Booking, amounts and block forms. Shared by the React Hook Form clients and the server
 * actions. Dates are YYYY-MM-DD calendar dates in Pacific/Auckland (from <input type="date">).
 */
import { z } from "zod";

import { gstFromInclusive } from "@/lib/gst";

import { dollarsToCents, idSchema } from "./properties";

export const MAX_STAY_NIGHTS = 90;
export const MAX_BLOCK_DAYS = 366;

/** Channels an admin can choose for a booking entered by hand. */
export const manualSources = ["manual", "direct", "airbnb", "bookabach", "trademe", "other"] as const;
export type ManualSource = (typeof manualSources)[number];

/** Reasons an admin can choose for a block ("not available" blocks come from imports). */
export const blockReasons = ["owner_stay", "maintenance", "other"] as const;
export type BlockReason = (typeof blockReasons)[number];
export const blockReasonLabels: Record<string, string> = {
  owner_stay: "Owner stay",
  maintenance: "Maintenance",
  channel_unavailable: "Not available (from the booking site)",
  other: "Other",
};

const isoDate = (message: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, message)
    .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), message);

/** Whole days between two YYYY-MM-DD dates. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

const NAME = /^[\p{L}][\p{L}'’ -]{0,59}$/u;

const firstName = z
  .string()
  .trim()
  .max(60, "Keep it under 60 characters.")
  .refine((v) => v === "" || NAME.test(v), "Letters only, e.g. Sarah.")
  .transform((v) => (v === "" ? null : v));

const guestCount = z
  .string()
  .trim()
  .refine((v) => v === "" || (/^\d{1,2}$/.test(v) && Number(v) >= 1 && Number(v) <= 50), "Enter 1 to 50 guests.")
  .transform((v) => (v === "" ? null : Number(v)));

const ownerNote = z
  .string()
  .trim()
  .max(1000, "Keep it under 1,000 characters.")
  .transform((v) => (v === "" ? null : v));

/** A booking entered by hand. */
export const manualBookingSchema = z
  .object({
    propertyId: idSchema,
    source: z.enum(manualSources, "Choose where the booking came from."),
    checkIn: isoDate("Choose the check-in date."),
    checkOut: isoDate("Choose the check-out date."),
    guestFirstName: firstName,
    guests: guestCount,
    notes: ownerNote,
  })
  .refine((v) => v.checkOut > v.checkIn, { path: ["checkOut"], message: "Check-out must be after check-in." })
  .refine((v) => v.checkOut <= v.checkIn || daysBetween(v.checkIn, v.checkOut) <= MAX_STAY_NIGHTS, {
    path: ["checkOut"],
    message: `A stay can be at most ${MAX_STAY_NIGHTS} nights.`,
  });
export type ManualBookingInput = z.input<typeof manualBookingSchema>;

/** What can be edited on an imported booking (its dates follow the booking site). */
export const importedBookingSchema = z.object({
  guestFirstName: firstName,
  guests: guestCount,
  notes: ownerNote,
});
export type ImportedBookingInput = z.input<typeof importedBookingSchema>;

const money = (label: string) =>
  z
    .string()
    .refine((v) => dollarsToCents(v) !== null, `Enter the ${label} in dollars, e.g. 1380 or 1380.50 (0 if none).`)
    .transform((v) => dollarsToCents(v)!);

const optionalMoney = z
  .string()
  .refine((v) => v.trim() === "" || dollarsToCents(v) !== null, "Enter an amount in dollars, or leave blank.")
  .transform((v) => (v.trim() === "" ? null : dollarsToCents(v)!));

/**
 * A booking's amounts, each GST-inclusive. The GST part is worked out by src/lib/gst.ts
 * unless the admin types the figure from the channel's report.
 * The GST treatment must be confirmed by an accountant (see src/lib/gst.ts).
 */
export const bookingAmountsSchema = z
  .object({
    gross: money("total paid by the guest"),
    grossGst: optionalMoney,
    channelFee: money("channel fee"),
    channelFeeGst: optionalMoney,
    cleaningFee: money("cleaning fee"),
    cleaningFeeGst: optionalMoney,
    adminNotes: z
      .string()
      .trim()
      .max(2000, "Keep it under 2,000 characters.")
      .transform((v) => (v === "" ? null : v)),
  })
  .refine((v) => v.grossGst === null || v.grossGst <= v.gross, { path: ["grossGst"], message: "GST can't be more than the amount." })
  .refine((v) => v.channelFeeGst === null || v.channelFeeGst <= v.channelFee, {
    path: ["channelFeeGst"],
    message: "GST can't be more than the amount.",
  })
  .refine((v) => v.cleaningFeeGst === null || v.cleaningFeeGst <= v.cleaningFee, {
    path: ["cleaningFeeGst"],
    message: "GST can't be more than the amount.",
  })
  .transform((v) => ({
    grossCents: v.gross,
    grossGstCents: v.grossGst ?? gstFromInclusive(v.gross),
    channelFeeCents: v.channelFee,
    channelFeeGstCents: v.channelFeeGst ?? gstFromInclusive(v.channelFee),
    cleaningFeeCents: v.cleaningFee,
    cleaningFeeGstCents: v.cleaningFeeGst ?? gstFromInclusive(v.cleaningFee),
    adminNotes: v.adminNotes,
  }));
export type BookingAmountsInput = z.input<typeof bookingAmountsSchema>;
export type BookingAmounts = z.output<typeof bookingAmountsSchema>;

/** A block the admin adds: an owner stay, maintenance or other. */
export const blockSchema = z
  .object({
    propertyId: idSchema,
    reason: z.enum(blockReasons, "Choose a reason."),
    startsOn: isoDate("Choose the first day."),
    endsOn: isoDate("Choose the day it's available again."),
    note: z
      .string()
      .trim()
      .max(500, "Keep it under 500 characters.")
      .transform((v) => (v === "" ? null : v)),
  })
  .refine((v) => v.endsOn > v.startsOn, { path: ["endsOn"], message: "Must be after the first day." })
  .refine((v) => v.endsOn <= v.startsOn || daysBetween(v.startsOn, v.endsOn) <= MAX_BLOCK_DAYS, {
    path: ["endsOn"],
    message: `A block can be at most ${MAX_BLOCK_DAYS} days. Add another for longer.`,
  });
export type BlockInput = z.input<typeof blockSchema>;

/** A blank booking form, optionally for one property. */
export const emptyManualBooking = (propertyId = ""): ManualBookingInput => ({
  propertyId,
  source: "manual",
  checkIn: "",
  checkOut: "",
  guestFirstName: "",
  guests: "",
  notes: "",
});

/** A blank block form, optionally for one property. */
export const emptyBlock = (propertyId = ""): BlockInput => ({
  propertyId,
  reason: "owner_stay",
  startsOn: "",
  endsOn: "",
  note: "",
});
