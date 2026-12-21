import "server-only";

import { monthEnd, monthStart } from "@/lib/bookings/calendar";
import { formatSource } from "@/lib/format";
import type { createClient } from "@/lib/supabase/server";

import {
  buildStatement,
  type BuiltStatement,
  type StatementAdjustment,
  type StatementBooking,
  type StatementSettings,
} from "./calculate";

/**
 * Gathers one owner's month from the database and writes it as a draft statement. Called
 * only from admin actions, with the signed-in admin's client (RLS: admins only).
 */

type Client = Awaited<ReturnType<typeof createClient>>;

export type OrganisationStatementSettings = StatementSettings & {
  businessGstNumber: string | null;
  footer: string | null;
};

export async function getOrganisationSettings(supabase: Client, organisationId: string): Promise<OrganisationStatementSettings> {
  const { data, error } = await supabase
    .from("organisations")
    .select("gst_registered, gst_number, gst_rate_bps, flat_rate_credit_bps, statement_footer")
    .eq("id", organisationId)
    .single();
  if (error || !data) throw new Error("statement_settings_unavailable");
  return {
    businessGstRegistered: data.gst_registered,
    businessGstNumber: data.gst_number,
    gstRateBps: data.gst_rate_bps,
    flatRateCreditBps: data.flat_rate_credit_bps,
    footer: data.statement_footer,
  };
}

type PrivateAmounts = {
  gross_cents: number | null;
  gross_gst_cents: number | null;
  channel_fee_cents: number | null;
  channel_fee_gst_cents: number | null;
  cleaning_fee_cents: number | null;
  cleaning_fee_gst_cents: number | null;
  amounts_entered_at: string | null;
};

/** Confirmed stays at the owner's properties that check out in the month (NZ dates). */
export async function ownerMonthBookings(supabase: Client, ownerId: string, month: string): Promise<StatementBooking[]> {
  const { data: shares } = await supabase
    .from("property_owners")
    .select("property_id, share_bps, properties(name, management_fee_bps)")
    .eq("owner_id", ownerId);
  if (!shares || shares.length === 0) return [];
  const byProperty = new Map(shares.map((s) => [s.property_id, s]));

  const { data } = await supabase
    .from("bookings")
    .select(
      "id, property_id, check_in, check_out, guest_first_name, source, " +
        "booking_private_details(gross_cents, gross_gst_cents, channel_fee_cents, channel_fee_gst_cents, cleaning_fee_cents, cleaning_fee_gst_cents, amounts_entered_at)",
    )
    .in("property_id", [...byProperty.keys()])
    .eq("status", "confirmed")
    .gte("check_out", monthStart(month))
    .lt("check_out", monthEnd(month))
    .order("check_out");

  type Row = {
    id: string;
    property_id: string;
    check_in: string;
    check_out: string;
    guest_first_name: string | null;
    source: string;
    booking_private_details: PrivateAmounts | PrivateAmounts[] | null;
  };
  return ((data ?? []) as unknown as Row[]).map((b) => {
    const share = byProperty.get(b.property_id)!;
    const property = share.properties as unknown as { name: string; management_fee_bps: number | null };
    const raw = b.booking_private_details;
    const p = Array.isArray(raw) ? raw[0] : raw;
    const entered = p && p.amounts_entered_at && p.gross_cents !== null;
    return {
      bookingId: b.id,
      propertyId: b.property_id,
      propertyName: property.name,
      checkIn: b.check_in,
      checkOut: b.check_out,
      guest: b.guest_first_name,
      channel: formatSource(b.source),
      amounts: entered
        ? {
            grossCents: p.gross_cents ?? 0,
            grossGstCents: p.gross_gst_cents ?? 0,
            channelFeeCents: p.channel_fee_cents ?? 0,
            channelFeeGstCents: p.channel_fee_gst_cents ?? 0,
            cleaningFeeCents: p.cleaning_fee_cents ?? 0,
            cleaningFeeGstCents: p.cleaning_fee_gst_cents ?? 0,
          }
        : null,
      shareBps: share.share_bps,
      managementFeeBps: property.management_fee_bps,
    };
  });
}

/** Owners with a confirmed stay checking out in the month at a property they own. */
export async function ownersWithStays(supabase: Client, month: string): Promise<string[]> {
  const { data: bookings } = await supabase
    .from("bookings")
    .select("property_id")
    .eq("status", "confirmed")
    .gte("check_out", monthStart(month))
    .lt("check_out", monthEnd(month));
  const properties = [...new Set((bookings ?? []).map((b) => b.property_id))];
  if (properties.length === 0) return [];
  const { data: shares } = await supabase.from("property_owners").select("owner_id").in("property_id", properties);
  return [...new Set((shares ?? []).map((s) => s.owner_id))];
}

export type DraftResult =
  | { ok: true; id: string; built: BuiltStatement }
  | { ok: false; code: "owner_not_found" | "already_issued" | "save_failed" };

/**
 * Creates or refreshes an owner's draft for the month: works the lines out again from
 * current bookings and settings, keeping the admin's adjustments. Issued statements are
 * never touched.
 */
export async function writeDraft(supabase: Client, ownerId: string, month: string): Promise<DraftResult> {
  const { data: owner } = await supabase
    .from("owners")
    .select("id, organisation_id, display_name, gst_registered")
    .eq("id", ownerId)
    .maybeSingle();
  if (!owner) return { ok: false, code: "owner_not_found" };

  const periodMonth = monthStart(month);
  const { data: existing } = await supabase
    .from("statements")
    .select("id, status")
    .eq("owner_id", ownerId)
    .eq("period_month", periodMonth)
    .neq("status", "void")
    .maybeSingle();
  if (existing && existing.status !== "draft") return { ok: false, code: "already_issued" };

  let adjustments: StatementAdjustment[] = [];
  if (existing) {
    const { data: manual } = await supabase
      .from("statement_lines")
      .select("property_id, property_name, description, amount_cents, gst_cents")
      .eq("statement_id", existing.id)
      .eq("is_manual", true)
      .order("sort_order");
    adjustments = (manual ?? []).map((l) => ({
      propertyId: l.property_id,
      propertyName: l.property_name,
      description: l.description,
      amountCents: l.amount_cents,
      gstCents: l.gst_cents,
    }));
  }

  const [settings, bookings] = await Promise.all([
    getOrganisationSettings(supabase, owner.organisation_id),
    ownerMonthBookings(supabase, ownerId, month),
  ]);
  const built = buildStatement({ bookings, adjustments, ownerGstRegistered: owner.gst_registered, settings });
  const t = built.totals;
  const row = {
    organisation_id: owner.organisation_id,
    owner_id: ownerId,
    period_month: periodMonth,
    owner_name: owner.display_name,
    owner_gst_registered: owner.gst_registered,
    business_gst_registered: settings.businessGstRegistered,
    business_gst_number: settings.businessGstRegistered ? settings.businessGstNumber : null,
    gst_rate_bps: settings.gstRateBps,
    flat_rate_credit_bps: settings.flatRateCreditBps,
    footer: settings.footer,
    gross_cents: t.grossCents,
    channel_fees_cents: t.channelFeesCents,
    cleaning_cents: t.cleaningCents,
    management_fee_cents: t.managementFeeCents,
    gst_cents: t.gstCents,
    flat_rate_credit_cents: t.flatRateCreditCents,
    adjustments_cents: t.adjustmentsCents,
    net_payout_cents: t.netPayoutCents,
    stays: t.stays,
  };

  let id = existing?.id;
  if (id) {
    const { error } = await supabase.from("statements").update(row).eq("id", id).eq("status", "draft");
    if (error) return { ok: false, code: "save_failed" };
  } else {
    const { data, error } = await supabase.from("statements").insert(row).select("id").single();
    if (error || !data) return { ok: false, code: error?.code === "23505" ? "already_issued" : "save_failed" };
    id = data.id;
  }

  const { error: clearError } = await supabase.from("statement_lines").delete().eq("statement_id", id);
  if (clearError) return { ok: false, code: "save_failed" };
  if (built.lines.length > 0) {
    const { error } = await supabase.from("statement_lines").insert(
      built.lines.map((l) => ({
        statement_id: id,
        organisation_id: owner.organisation_id,
        property_id: l.propertyId,
        property_name: l.propertyName,
        booking_id: l.bookingId,
        stay_check_in: l.stayCheckIn,
        stay_check_out: l.stayCheckOut,
        line_type: l.lineType,
        description: l.description,
        amount_cents: l.amountCents,
        gst_cents: l.gstCents,
        is_manual: l.isManual,
        sort_order: l.sortOrder,
      })),
    );
    if (error) return { ok: false, code: "save_failed" };
  }
  return { ok: true, id: id!, built };
}
