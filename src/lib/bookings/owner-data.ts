import "server-only";

import { createClient } from "@/lib/supabase/server";

import { monthEnd, monthStart, nightsWithin } from "./calendar";

/**
 * The owner portal's reads of bookings and blocks. Row-level security limits every query
 * to the signed-in owner's own properties. Owners see dates, nights, the guest's first
 * name, guests and the channel; amounts live in an admin-only table and never reach here.
 */

export type OwnerStay = {
  id: string;
  propertyId: string;
  propertyName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guest: string | null;
  guests: number | null;
  source: string;
  note: string | null;
};

export type OwnerBlock = {
  id: string;
  propertyId: string;
  startsOn: string;
  endsOn: string;
  reason: string;
  note: string | null;
};

type StayRow = {
  id: string;
  property_id: string;
  check_in: string;
  check_out: string;
  nights: number;
  guest_first_name: string | null;
  guests: number | null;
  source: string;
  notes: string | null;
  properties: { name: string } | null;
};

const staySelect = "id, property_id, check_in, check_out, nights, guest_first_name, guests, source, notes, properties(name)";

function toStay(b: StayRow): OwnerStay {
  return {
    id: b.id,
    propertyId: b.property_id,
    propertyName: b.properties?.name ?? "",
    checkIn: b.check_in,
    checkOut: b.check_out,
    nights: b.nights,
    guest: b.guest_first_name,
    guests: b.guests,
    source: b.source,
    note: b.notes,
  };
}

/** One property's confirmed stays and blocks that touch a month ("2027-01"). */
export async function getOwnerMonth(propertyId: string, month: string) {
  const from = monthStart(month);
  const to = monthEnd(month);
  const supabase = await createClient();
  const [{ data: stays }, { data: blocks }] = await Promise.all([
    supabase
      .from("bookings")
      .select(staySelect)
      .eq("property_id", propertyId)
      .eq("status", "confirmed")
      .lt("check_in", to)
      .gt("check_out", from)
      .order("check_in"),
    supabase
      .from("blocks")
      .select("id, property_id, starts_on, ends_on, reason, note")
      .eq("property_id", propertyId)
      .lt("starts_on", to)
      .gt("ends_on", from)
      .order("starts_on"),
  ]);
  return {
    stays: ((stays ?? []) as unknown as StayRow[]).map(toStay),
    blocks: (blocks ?? []).map(
      (b): OwnerBlock => ({
        id: b.id,
        propertyId: b.property_id,
        startsOn: b.starts_on,
        endsOn: b.ends_on,
        reason: b.reason,
        note: b.note,
      }),
    ),
  };
}

/** Nights booked this month across all the owner's places. */
export async function getNightsBookedInMonth(month: string): Promise<{ nights: number; stays: number }> {
  const from = monthStart(month);
  const to = monthEnd(month);
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookings")
    .select("check_in, check_out, properties!inner(archived_at)")
    .eq("status", "confirmed")
    .is("properties.archived_at", null)
    .lt("check_in", to)
    .gt("check_out", from);
  const rows = data ?? [];
  return {
    nights: rows.reduce((sum, b) => sum + nightsWithin(b.check_in, b.check_out, from, to), 0),
    stays: rows.length,
  };
}

/** The next stays (current or upcoming), optionally at one property. */
export async function getNextStays(today: string, limit: number, propertyId?: string): Promise<OwnerStay[]> {
  const supabase = await createClient();
  let query = supabase.from("bookings").select(staySelect).eq("status", "confirmed").gt("check_out", today);
  if (propertyId) query = query.eq("property_id", propertyId);
  const { data } = await query.order("check_in").limit(limit);
  return ((data ?? []) as unknown as StayRow[]).map(toStay);
}
