import "server-only";

import { centsToDollars } from "@/lib/validation/properties";
import { createClient } from "@/lib/supabase/server";
import type { BookingAmountsInput, ImportedBookingInput, ManualBookingInput, BlockInput } from "@/lib/validation/bookings";

import { addDays, findClashes } from "./calendar";

/**
 * What the admin's bookings pages show. Read with the signed-in client (RLS: admins see
 * everything in their organisation).
 */

export type TimelineStay = {
  id: string;
  kind: "stay";
  start: string;
  end: string;
  guest: string | null;
  source: string;
  clash: boolean;
};
export type TimelineBlock = { id: string; kind: "block"; start: string; end: string; reason: string; clash: boolean };
export type TimelineRow = { id: string; name: string; items: (TimelineStay | TimelineBlock)[] };

/** Every active property's confirmed stays and blocks that touch [start, start + days). */
export async function getTimeline(start: string, days: number): Promise<TimelineRow[]> {
  const end = addDays(start, days);
  const supabase = await createClient();
  const [{ data: properties }, { data: bookings }, { data: blocks }] = await Promise.all([
    supabase.from("properties").select("id, name").is("archived_at", null).order("name"),
    supabase
      .from("bookings")
      .select("id, property_id, check_in, check_out, guest_first_name, source")
      .eq("status", "confirmed")
      .lt("check_in", end)
      .gt("check_out", start)
      .order("check_in"),
    supabase
      .from("blocks")
      .select("id, property_id, starts_on, ends_on, reason")
      .lt("starts_on", end)
      .gt("ends_on", start)
      .order("starts_on"),
  ]);

  const periods = [
    ...(bookings ?? []).map((b) => ({ id: b.id, propertyId: b.property_id, start: b.check_in, end: b.check_out })),
    ...(blocks ?? []).map((b) => ({ id: b.id, propertyId: b.property_id, start: b.starts_on, end: b.ends_on })),
  ];
  const clashes = findClashes(periods);

  return (properties ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    items: [
      ...(bookings ?? [])
        .filter((b) => b.property_id === p.id)
        .map(
          (b): TimelineStay => ({
            id: b.id,
            kind: "stay",
            start: b.check_in,
            end: b.check_out,
            guest: b.guest_first_name,
            source: b.source,
            clash: clashes.has(b.id),
          }),
        ),
      ...(blocks ?? [])
        .filter((b) => b.property_id === p.id)
        .map(
          (b): TimelineBlock => ({
            id: b.id,
            kind: "block",
            start: b.starts_on,
            end: b.ends_on,
            reason: b.reason,
            clash: clashes.has(b.id),
          }),
        ),
    ].sort((a, b) => a.start.localeCompare(b.start)),
  }));
}

export type BookingListRow = {
  id: string;
  propertyId: string;
  property: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guest: string;
  source: string;
  status: "confirmed" | "cancelled";
  amountsEntered: boolean;
  imported: boolean;
};

/** Every booking, newest check-in first (the list view filters on the client). */
export async function getBookingList(): Promise<BookingListRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookings")
    .select(
      "id, property_id, check_in, check_out, nights, guest_first_name, source, status, external_uid, " +
        "properties!inner(name, archived_at), booking_private_details(amounts_entered_at)",
    )
    .order("check_in", { ascending: false })
    .limit(2000);
  type Row = {
    id: string;
    property_id: string;
    check_in: string;
    check_out: string;
    nights: number;
    guest_first_name: string | null;
    source: string;
    status: "confirmed" | "cancelled";
    external_uid: string | null;
    properties: { name: string; archived_at: string | null };
    booking_private_details: { amounts_entered_at: string | null } | { amounts_entered_at: string | null }[] | null;
  };
  return ((data ?? []) as unknown as Row[]).map((b) => {
    const priv = Array.isArray(b.booking_private_details) ? b.booking_private_details[0] : b.booking_private_details;
    return {
      id: b.id,
      propertyId: b.property_id,
      property: b.properties.name,
      checkIn: b.check_in,
      checkOut: b.check_out,
      nights: b.nights,
      guest: b.guest_first_name ?? "",
      source: b.source,
      status: b.status,
      amountsEntered: !!priv?.amounts_entered_at,
      imported: b.external_uid !== null,
    };
  });
}

export async function getPropertyOptions() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("properties")
    .select("id, name, cleaning_fee_cents")
    .is("archived_at", null)
    .order("name");
  return (data ?? []).map((p) => ({ id: p.id, name: p.name }));
}

/** One booking with its amounts, for the booking editor. */
export async function getBookingForAdmin(id: string) {
  const supabase = await createClient();
  const { data: b } = await supabase
    .from("bookings")
    .select(
      "id, property_id, source, external_uid, status, guest_first_name, guests, check_in, check_out, nights, notes, created_at, " +
        "properties(name, cleaning_fee_cents), " +
        "booking_private_details(gross_cents, gross_gst_cents, channel_fee_cents, channel_fee_gst_cents, cleaning_fee_cents, cleaning_fee_gst_cents, amounts_entered_at, admin_notes)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!b) return null;
  type Priv = {
    gross_cents: number | null;
    gross_gst_cents: number | null;
    channel_fee_cents: number | null;
    channel_fee_gst_cents: number | null;
    cleaning_fee_cents: number | null;
    cleaning_fee_gst_cents: number | null;
    amounts_entered_at: string | null;
    admin_notes: string | null;
  };
  const row = b as unknown as {
    id: string;
    property_id: string;
    source: string;
    external_uid: string | null;
    status: "confirmed" | "cancelled";
    guest_first_name: string | null;
    guests: number | null;
    check_in: string;
    check_out: string;
    nights: number;
    notes: string | null;
    properties: { name: string; cleaning_fee_cents: number | null };
    booking_private_details: Priv | Priv[] | null;
  };
  const priv = Array.isArray(row.booking_private_details) ? row.booking_private_details[0] : row.booking_private_details;
  const dollars = (c: number | null | undefined) => (c == null ? "" : centsToDollars(c));

  const manual: ManualBookingInput = {
    propertyId: row.property_id,
    source: (["manual", "direct", "airbnb", "bookabach", "trademe", "other"].includes(row.source)
      ? row.source
      : "manual") as ManualBookingInput["source"],
    checkIn: row.check_in,
    checkOut: row.check_out,
    guestFirstName: row.guest_first_name ?? "",
    guests: row.guests?.toString() ?? "",
    notes: row.notes ?? "",
  };
  const imported: ImportedBookingInput = {
    guestFirstName: row.guest_first_name ?? "",
    guests: row.guests?.toString() ?? "",
    notes: row.notes ?? "",
  };
  // GST fields start empty (worked out on save) unless they differ from the standard split.
  const amounts: BookingAmountsInput = {
    gross: dollars(priv?.gross_cents),
    grossGst: "",
    channelFee: dollars(priv?.channel_fee_cents ?? (priv ? null : 0)),
    channelFeeGst: "",
    // A new booking starts with the property's cleaning fee.
    cleaningFee: dollars(priv?.cleaning_fee_cents ?? row.properties.cleaning_fee_cents),
    cleaningFeeGst: "",
    adminNotes: priv?.admin_notes ?? "",
  };

  return {
    id: row.id,
    propertyId: row.property_id,
    propertyName: row.properties.name,
    source: row.source,
    imported: row.external_uid !== null,
    status: row.status,
    checkIn: row.check_in,
    checkOut: row.check_out,
    nights: row.nights,
    guest: row.guest_first_name,
    manual,
    importedValues: imported,
    amounts,
    storedGst: priv
      ? {
          gross: priv.gross_gst_cents,
          channelFee: priv.channel_fee_gst_cents,
          cleaningFee: priv.cleaning_fee_gst_cents,
        }
      : null,
    amountsEnteredAt: priv?.amounts_entered_at ?? null,
  };
}

/** One block, for the block editor. */
export async function getBlockForAdmin(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("blocks")
    .select("id, property_id, starts_on, ends_on, reason, source, external_uid, note, properties(name)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const values: BlockInput = {
    propertyId: data.property_id,
    reason: (["owner_stay", "maintenance", "other"].includes(data.reason) ? data.reason : "other") as BlockInput["reason"],
    startsOn: data.starts_on,
    endsOn: data.ends_on,
    note: data.note ?? "",
  };
  return {
    id: data.id,
    propertyId: data.property_id,
    propertyName: (data.properties as unknown as { name: string }).name,
    imported: data.external_uid !== null,
    reason: data.reason,
    source: data.source,
    startsOn: data.starts_on,
    endsOn: data.ends_on,
    note: data.note,
    values,
  };
}

/** Upcoming blocks at one property, for the property editor. */
export async function getUpcomingBlocks(propertyId: string, today: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("blocks")
    .select("id, starts_on, ends_on, reason, note, external_uid")
    .eq("property_id", propertyId)
    .gt("ends_on", today)
    .order("starts_on")
    .limit(20);
  return (data ?? []).map((b) => ({
    id: b.id,
    startsOn: b.starts_on,
    endsOn: b.ends_on,
    reason: b.reason,
    note: b.note,
    imported: b.external_uid !== null,
  }));
}

/** Confirmed stays that have started but have no amounts yet. */
export async function countBookingsNeedingAmounts(today: string): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookings")
    .select("id, booking_private_details(amounts_entered_at)")
    .eq("status", "confirmed")
    .lte("check_in", today);
  return (data ?? []).filter((b) => {
    const raw = b.booking_private_details as unknown;
    const priv = (Array.isArray(raw) ? raw[0] : raw) as { amounts_entered_at: string | null } | null;
    return !priv?.amounts_entered_at;
  }).length;
}
