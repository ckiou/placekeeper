import "server-only";

import { monthStart } from "@/lib/bookings/calendar";
import { createClient } from "@/lib/supabase/server";

import type { StatementLineType } from "./calculate";

/**
 * Reads statements with the signed-in user's client. RLS decides what comes back: admins
 * see every statement in their organisation, an owner only their own issued ones.
 */

export type ViewLine = {
  id: string;
  lineType: StatementLineType;
  description: string;
  amountCents: number;
  gstCents: number;
  isManual: boolean;
};

export type ViewStay = { bookingId: string | null; checkIn: string; checkOut: string; lines: ViewLine[] };

export type ViewProperty = { propertyId: string; propertyName: string; stays: ViewStay[]; adjustments: ViewLine[] };

export type StatementView = {
  id: string;
  ownerId: string;
  ownerName: string;
  month: string;
  status: "draft" | "issued" | "void";
  number: string | null;
  ownerGstRegistered: boolean;
  businessGstRegistered: boolean;
  businessGstNumber: string | null;
  gstRateBps: number;
  flatRateCreditBps: number;
  footer: string | null;
  totals: {
    grossCents: number;
    channelFeesCents: number;
    cleaningCents: number;
    managementFeeCents: number;
    gstCents: number;
    flatRateCreditCents: number;
    adjustmentsCents: number;
    netPayoutCents: number;
    stays: number;
  };
  issuedAt: string | null;
  emailedAt: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  pdfPath: string | null;
  updatedAt: string;
  properties: ViewProperty[];
};

const statementColumns =
  "id, owner_id, owner_name, period_month, status, number, owner_gst_registered, business_gst_registered, business_gst_number, " +
  "gst_rate_bps, flat_rate_credit_bps, footer, gross_cents, channel_fees_cents, cleaning_cents, management_fee_cents, gst_cents, " +
  "flat_rate_credit_cents, adjustments_cents, net_payout_cents, stays, issued_at, emailed_at, voided_at, void_reason, pdf_path, updated_at";

type StatementRow = {
  id: string;
  owner_id: string;
  owner_name: string;
  period_month: string;
  status: "draft" | "issued" | "void";
  number: string | null;
  owner_gst_registered: boolean;
  business_gst_registered: boolean;
  business_gst_number: string | null;
  gst_rate_bps: number;
  flat_rate_credit_bps: number;
  footer: string | null;
  gross_cents: number;
  channel_fees_cents: number;
  cleaning_cents: number;
  management_fee_cents: number;
  gst_cents: number;
  flat_rate_credit_cents: number;
  adjustments_cents: number;
  net_payout_cents: number;
  stays: number;
  issued_at: string | null;
  emailed_at: string | null;
  voided_at: string | null;
  void_reason: string | null;
  pdf_path: string | null;
  updated_at: string;
};

function toView(s: StatementRow, properties: ViewProperty[]): StatementView {
  return {
    id: s.id,
    ownerId: s.owner_id,
    ownerName: s.owner_name,
    month: s.period_month.slice(0, 7),
    status: s.status,
    number: s.number,
    ownerGstRegistered: s.owner_gst_registered,
    businessGstRegistered: s.business_gst_registered,
    businessGstNumber: s.business_gst_number,
    gstRateBps: s.gst_rate_bps,
    flatRateCreditBps: s.flat_rate_credit_bps,
    footer: s.footer,
    totals: {
      grossCents: s.gross_cents,
      channelFeesCents: s.channel_fees_cents,
      cleaningCents: s.cleaning_cents,
      managementFeeCents: s.management_fee_cents,
      gstCents: s.gst_cents,
      flatRateCreditCents: s.flat_rate_credit_cents,
      adjustmentsCents: s.adjustments_cents,
      netPayoutCents: s.net_payout_cents,
      stays: s.stays,
    },
    issuedAt: s.issued_at,
    emailedAt: s.emailed_at,
    voidedAt: s.voided_at,
    voidReason: s.void_reason,
    pdfPath: s.pdf_path,
    updatedAt: s.updated_at,
    properties,
  };
}

/** One statement with its lines grouped by property and stay. */
export async function getStatementView(id: string): Promise<StatementView | null> {
  const supabase = await createClient();
  const [{ data: s }, { data: lines }] = await Promise.all([
    supabase.from("statements").select(statementColumns).eq("id", id).maybeSingle(),
    supabase
      .from("statement_lines")
      .select("id, property_id, property_name, booking_id, stay_check_in, stay_check_out, line_type, description, amount_cents, gst_cents, is_manual, sort_order")
      .eq("statement_id", id)
      .order("sort_order"),
  ]);
  if (!s) return null;

  const properties: ViewProperty[] = [];
  for (const l of lines ?? []) {
    let property = properties.find((p) => p.propertyId === l.property_id);
    if (!property) {
      property = { propertyId: l.property_id, propertyName: l.property_name, stays: [], adjustments: [] };
      properties.push(property);
    }
    const line: ViewLine = {
      id: l.id,
      lineType: l.line_type,
      description: l.description,
      amountCents: l.amount_cents,
      gstCents: l.gst_cents,
      isManual: l.is_manual,
    };
    if (l.is_manual || !l.stay_check_in || !l.stay_check_out) {
      property.adjustments.push(line);
      continue;
    }
    let stay = property.stays.find((x) => x.bookingId === l.booking_id && x.checkIn === l.stay_check_in);
    if (!stay) {
      stay = { bookingId: l.booking_id, checkIn: l.stay_check_in, checkOut: l.stay_check_out, lines: [] };
      property.stays.push(stay);
    }
    stay.lines.push(line);
  }
  return toView(s as unknown as StatementRow, properties);
}

export type StatementSummary = {
  id: string;
  ownerId: string;
  ownerName: string;
  month: string;
  status: "draft" | "issued" | "void";
  number: string | null;
  netPayoutCents: number;
  stays: number;
  issuedAt: string | null;
  emailedAt: string | null;
};

const summary = (s: StatementRow): StatementSummary => ({
  id: s.id,
  ownerId: s.owner_id,
  ownerName: s.owner_name,
  month: s.period_month.slice(0, 7),
  status: s.status,
  number: s.number,
  netPayoutCents: s.net_payout_cents,
  stays: s.stays,
  issuedAt: s.issued_at,
  emailedAt: s.emailed_at,
});

/** Every statement for a month (admin), void ones included. */
export async function getMonthStatements(month: string): Promise<StatementSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("statements")
    .select(statementColumns)
    .eq("period_month", monthStart(month))
    .order("owner_name");
  return ((data ?? []) as unknown as StatementRow[]).map(summary);
}

/** The signed-in owner's statements, newest first (RLS: issued and void only). */
export async function getMyStatements(): Promise<StatementSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("statements")
    .select(statementColumns)
    .neq("status", "draft")
    .order("period_month", { ascending: false })
    .order("issued_at", { ascending: false });
  return ((data ?? []) as unknown as StatementRow[]).map(summary);
}
