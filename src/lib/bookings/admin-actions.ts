"use server";

import { refresh } from "next/cache";

import { requireAdmin } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { FormResult } from "@/lib/validation/auth";
import { blockSchema, bookingAmountsSchema, importedBookingSchema, manualBookingSchema } from "@/lib/validation/bookings";
import { idSchema } from "@/lib/validation/properties";

/**
 * Admin Server Actions for bookings, their amounts, and blocks. Each one checks the admin
 * again (Data Access Layer) and writes with the signed-in client, so RLS applies too.
 * Imported bookings keep the dates their booking site gives them; only manual ones can
 * change dates or be cancelled here.
 */

const failed: FormResult = { ok: false, message: "That didn't save. Please try again." };
const invalid: FormResult = { ok: false, message: "Some fields need fixing first." };
const unknownBooking: FormResult = { ok: false, message: "Unknown booking." };
const unknownBlock: FormResult = { ok: false, message: "Unknown block." };

type Created = FormResult & { id?: string };

async function propertyExists(propertyId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("properties").select("id").eq("id", propertyId).is("archived_at", null).maybeSingle();
  return !!data;
}

export async function createBooking(values: unknown): Promise<Created> {
  const admin = await requireAdmin();
  const parsed = manualBookingSchema.safeParse(values);
  if (!parsed.success) return invalid;
  const v = parsed.data;
  if (!(await propertyExists(v.propertyId))) return { ok: false, message: "Choose a property." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .insert({
      organisation_id: admin.organisationId,
      property_id: v.propertyId,
      source: v.source,
      status: "confirmed",
      check_in: v.checkIn,
      check_out: v.checkOut,
      guest_first_name: v.guestFirstName,
      guests: v.guests,
      notes: v.notes,
    })
    .select("id")
    .single();
  if (error) {
    console.error("createBooking failed", error.code);
    return failed;
  }
  return { ok: true, message: "Booking added.", id: data.id };
}

async function loadBooking(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("bookings").select("id, external_uid, status").eq("id", id).maybeSingle();
  return data;
}

export async function saveManualBooking(id: string, values: unknown): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknownBooking;
  const parsed = manualBookingSchema.safeParse(values);
  if (!parsed.success) return invalid;
  const booking = await loadBooking(id);
  if (!booking) return unknownBooking;
  if (booking.external_uid !== null) return { ok: false, message: "Imported bookings take their dates from the booking site." };
  const v = parsed.data;
  if (!(await propertyExists(v.propertyId))) return { ok: false, message: "Choose a property." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("bookings")
    .update({
      property_id: v.propertyId,
      source: v.source,
      check_in: v.checkIn,
      check_out: v.checkOut,
      guest_first_name: v.guestFirstName,
      guests: v.guests,
      notes: v.notes,
    })
    .eq("id", id);
  if (error) {
    console.error("saveManualBooking failed", error.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Booking saved." };
}

export async function saveImportedBooking(id: string, values: unknown): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknownBooking;
  const parsed = importedBookingSchema.safeParse(values);
  if (!parsed.success) return invalid;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .update({ guest_first_name: parsed.data.guestFirstName, guests: parsed.data.guests, notes: parsed.data.notes })
    .eq("id", id)
    .select("id");
  if (error || data.length !== 1) {
    console.error("saveImportedBooking failed", error?.code ?? "no row");
    return error ? failed : unknownBooking;
  }
  refresh();
  return { ok: true, message: "Booking saved." };
}

/**
 * Saves a booking's amounts (GST-inclusive, GST stored separately; see
 * src/lib/validation/bookings.ts). The GST treatment must be confirmed by an accountant.
 */
export async function saveBookingAmounts(id: string, values: unknown): Promise<FormResult> {
  const admin = await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknownBooking;
  const parsed = bookingAmountsSchema.safeParse(values);
  if (!parsed.success) return invalid;
  if (!(await loadBooking(id))) return unknownBooking;
  const a = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.from("booking_private_details").upsert(
    {
      booking_id: id,
      organisation_id: admin.organisationId,
      gross_cents: a.grossCents,
      gross_gst_cents: a.grossGstCents,
      channel_fee_cents: a.channelFeeCents,
      channel_fee_gst_cents: a.channelFeeGstCents,
      cleaning_fee_cents: a.cleaningFeeCents,
      cleaning_fee_gst_cents: a.cleaningFeeGstCents,
      amounts_entered_at: new Date().toISOString(),
      admin_notes: a.adminNotes,
    },
    { onConflict: "booking_id" },
  );
  if (error) {
    console.error("saveBookingAmounts failed", error.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Amounts saved." };
}

/** Cancels or restores a manual booking. Imported bookings follow their booking site. */
export async function setBookingCancelled(id: string, cancelled: boolean): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknownBooking;
  const booking = await loadBooking(id);
  if (!booking) return unknownBooking;
  if (booking.external_uid !== null) {
    return { ok: false, message: "Cancel imported bookings on the booking site; the next import follows it." };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("bookings")
    .update({ status: cancelled ? "cancelled" : "confirmed" })
    .eq("id", id);
  if (error) {
    console.error("setBookingCancelled failed", error.code);
    return failed;
  }
  refresh();
  return { ok: true, message: cancelled ? "Booking cancelled. It's hidden from calendars." : "Booking restored." };
}

export async function createBlock(values: unknown): Promise<Created> {
  const admin = await requireAdmin();
  const parsed = blockSchema.safeParse(values);
  if (!parsed.success) return invalid;
  const v = parsed.data;
  if (!(await propertyExists(v.propertyId))) return { ok: false, message: "Choose a property." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("blocks")
    .insert({
      organisation_id: admin.organisationId,
      property_id: v.propertyId,
      starts_on: v.startsOn,
      ends_on: v.endsOn,
      reason: v.reason,
      note: v.note,
    })
    .select("id")
    .single();
  if (error) {
    console.error("createBlock failed", error.code);
    return failed;
  }
  return { ok: true, message: "Block added.", id: data.id };
}

async function loadEditableBlock(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("blocks").select("id, external_uid").eq("id", id).maybeSingle();
  return data;
}

export async function saveBlock(id: string, values: unknown): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknownBlock;
  const parsed = blockSchema.safeParse(values);
  if (!parsed.success) return invalid;
  const block = await loadEditableBlock(id);
  if (!block) return unknownBlock;
  if (block.external_uid !== null) return { ok: false, message: "This block comes from the booking site's calendar." };
  const v = parsed.data;
  if (!(await propertyExists(v.propertyId))) return { ok: false, message: "Choose a property." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("blocks")
    .update({ property_id: v.propertyId, starts_on: v.startsOn, ends_on: v.endsOn, reason: v.reason, note: v.note })
    .eq("id", id);
  if (error) {
    console.error("saveBlock failed", error.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Block saved." };
}

export async function deleteBlock(id: string): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknownBlock;
  const block = await loadEditableBlock(id);
  if (!block) return unknownBlock;
  if (block.external_uid !== null) return { ok: false, message: "This block comes from the booking site's calendar." };
  const supabase = await createClient();
  const { error } = await supabase.from("blocks").delete().eq("id", id);
  if (error) {
    console.error("deleteBlock failed", error.code);
    return failed;
  }
  return { ok: true, message: "Block deleted." };
}
