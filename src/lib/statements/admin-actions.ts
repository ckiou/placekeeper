"use server";

import { refresh } from "next/cache";

import { requireAdmin } from "@/lib/auth/dal";
import { formatMonth } from "@/lib/bookings/calendar";
import { buildStatementReady } from "@/lib/email/statement-ready";
import { sendEmail } from "@/lib/email/send";
import { publicEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FormResult } from "@/lib/validation/auth";
import { idSchema } from "@/lib/validation/properties";
import { adjustmentSchema, monthSchema, statementSettingsSchema, voidSchema } from "@/lib/validation/statements";

import { adjustmentGst, statementNumber } from "./calculate";
import { getStatementView } from "./data";
import { getOrganisationSettings, ownersWithStays, writeDraft } from "./drafts";
import { renderStatementPdf } from "./pdf";

/**
 * Admin Server Actions for statements. Each checks the admin again (Data Access Layer) and
 * writes with the signed-in client, so RLS applies. Only the PDF upload uses the secret key:
 * the statements bucket has no write policies. Never log names, emails or amounts.
 */

const failed: FormResult = { ok: false, message: "That didn't save. Please try again." };
const invalid: FormResult = { ok: false, message: "Some fields need fixing first." };
const unknown: FormResult = { ok: false, message: "Unknown statement." };

async function loadStatement(id: string) {
  if (!idSchema.safeParse(id).success) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("statements")
    .select("id, owner_id, period_month, status, number, pdf_path, emailed_at")
    .eq("id", id)
    .maybeSingle();
  return data;
}

const monthOf = (periodMonth: string) => periodMonth.slice(0, 7);

/** Creates or refreshes a draft for every owner with a stay checking out in the month. */
export async function prepareDrafts(month: string): Promise<FormResult> {
  await requireAdmin();
  if (!monthSchema.safeParse(month).success) return { ok: false, message: "Choose a month." };
  const supabase = await createClient();
  const owners = await ownersWithStays(supabase, month);
  let prepared = 0;
  let issued = 0;
  for (const ownerId of owners) {
    const result = await writeDraft(supabase, ownerId, month);
    if (result.ok) prepared += 1;
    else if (result.code === "already_issued") issued += 1;
    else {
      console.error("prepareDrafts failed", result.code);
      refresh();
      return failed;
    }
  }
  refresh();
  if (owners.length === 0) return { ok: true, message: `No stays checked out in ${formatMonth(month)}.` };
  const parts = [`${prepared} draft${prepared === 1 ? "" : "s"} ready`];
  if (issued > 0) parts.push(`${issued} already issued`);
  return { ok: true, message: `${parts.join(", ")}.` };
}

/** Works a draft out again from current bookings and settings, keeping adjustments. */
export async function refreshDraft(id: string): Promise<FormResult> {
  await requireAdmin();
  const statement = await loadStatement(id);
  if (!statement) return unknown;
  if (statement.status !== "draft") return { ok: false, message: "Only drafts can be refreshed." };
  const result = await writeDraft(await createClient(), statement.owner_id, monthOf(statement.period_month));
  if (!result.ok) {
    console.error("refreshDraft failed", result.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Draft refreshed from the latest bookings." };
}

export async function deleteDraft(id: string): Promise<FormResult> {
  await requireAdmin();
  const statement = await loadStatement(id);
  if (!statement) return unknown;
  if (statement.status !== "draft") return { ok: false, message: "Issued statements can't be deleted. Void it instead." };
  const supabase = await createClient();
  const { error } = await supabase.from("statements").delete().eq("id", id).eq("status", "draft");
  if (error) {
    console.error("deleteDraft failed", error.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Draft deleted." };
}

export async function addAdjustment(statementId: string, values: unknown): Promise<FormResult> {
  const admin = await requireAdmin();
  const statement = await loadStatement(statementId);
  if (!statement) return unknown;
  if (statement.status !== "draft") return { ok: false, message: "Issued statements can't change. Void it and prepare a new one." };
  const parsed = adjustmentSchema.safeParse(values);
  if (!parsed.success) return invalid;
  const v = parsed.data;

  const supabase = await createClient();
  const { data: share } = await supabase
    .from("property_owners")
    .select("properties(name)")
    .eq("owner_id", statement.owner_id)
    .eq("property_id", v.propertyId)
    .maybeSingle();
  const property = share?.properties as unknown as { name: string } | null;
  if (!property) return { ok: false, message: "Choose one of this owner's properties." };

  const settings = await getOrganisationSettings(supabase, admin.organisationId);
  const amount = v.direction === "charge" ? -v.amount : v.amount;
  const gst = v.gst === null ? adjustmentGst(amount, settings) : v.direction === "charge" && v.gst > 0 ? -v.gst : v.gst;

  const { error } = await supabase.from("statement_lines").insert({
    statement_id: statementId,
    organisation_id: admin.organisationId,
    property_id: v.propertyId,
    property_name: property.name,
    line_type: "adjustment",
    description: v.description,
    amount_cents: amount,
    gst_cents: gst,
    is_manual: true,
    sort_order: 100_000,
  });
  if (error) {
    console.error("addAdjustment failed", error.code);
    return failed;
  }
  // Work the totals out again with the new line in.
  const result = await writeDraft(supabase, statement.owner_id, monthOf(statement.period_month));
  if (!result.ok) {
    console.error("addAdjustment refresh failed", result.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Adjustment added." };
}

export async function removeAdjustment(statementId: string, lineId: string): Promise<FormResult> {
  await requireAdmin();
  const statement = await loadStatement(statementId);
  if (!statement) return unknown;
  if (statement.status !== "draft") return { ok: false, message: "Issued statements can't change." };
  if (!idSchema.safeParse(lineId).success) return { ok: false, message: "Unknown adjustment." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("statement_lines")
    .delete()
    .eq("id", lineId)
    .eq("statement_id", statementId)
    .eq("is_manual", true);
  if (error) {
    console.error("removeAdjustment failed", error.code);
    return failed;
  }
  const result = await writeDraft(supabase, statement.owner_id, monthOf(statement.period_month));
  if (!result.ok) {
    console.error("removeAdjustment refresh failed", result.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Adjustment removed." };
}

/** Emails the owner a link to the statement. Records the time only when Resend sent it. */
async function emailOwner(statementId: string): Promise<"sent" | "skipped" | "failed"> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("statements")
    .select("id, period_month, owner_name, owners(email)")
    .eq("id", statementId)
    .maybeSingle();
  const email = (data?.owners as unknown as { email: string } | null)?.email;
  if (!data || !email) return "failed";
  const message = buildStatementReady({
    ownerName: data.owner_name,
    monthLabel: formatMonth(monthOf(data.period_month)),
    statementUrl: `${publicEnv.siteUrl}/portal/statements/${statementId}`,
  });
  const result = await sendEmail({ to: email, ...message, idempotencyKey: `statement-${statementId}` });
  if (result.status === "sent") {
    const { error } = await supabase.from("statements").update({ emailed_at: new Date().toISOString() }).eq("id", statementId);
    if (error) console.error("statement emailed_at failed", error.code);
    return "sent";
  }
  if (result.status === "failed") console.error("statement email failed", result.reason);
  return result.status;
}

/** Next number for the month: one more than the highest used (void ones keep theirs). */
async function nextNumber(month: string): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("statements")
    .select("number")
    .like("number", `PK-${month}-%`)
    .order("number", { ascending: false })
    .limit(1);
  const last = data?.[0]?.number;
  return statementNumber(month, last ? Number(last.slice(-4)) + 1 : 1);
}

/**
 * Issues a draft: works it out once more, then numbers it, renders and stores the PDF,
 * marks it issued (fixed from then on) and emails the owner a link.
 */
export async function issueStatement(id: string): Promise<FormResult> {
  const admin = await requireAdmin();
  const statement = await loadStatement(id);
  if (!statement) return unknown;
  if (statement.status !== "draft") return { ok: false, message: "This statement has already been issued." };
  const month = monthOf(statement.period_month);
  const supabase = await createClient();

  const draft = await writeDraft(supabase, statement.owner_id, month);
  if (!draft.ok) {
    console.error("issueStatement refresh failed", draft.code);
    return failed;
  }
  refresh();
  const missing = draft.built.missingAmounts.length;
  if (missing > 0) {
    return { ok: false, message: `${missing} stay${missing === 1 ? " needs its" : "s need their"} amounts entered before this can be issued.` };
  }
  if (draft.built.missingFee.length > 0) {
    return { ok: false, message: `Set the management fee for ${draft.built.missingFee.join(", ")} first.` };
  }
  if (draft.built.lines.length === 0) return { ok: false, message: "There's nothing on this statement to issue." };

  const view = await getStatementView(id);
  if (!view) return failed;
  const storage = createAdminClient().storage.from("statements");

  // Two admins issuing at once could pick the same number: try the next one.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const number = await nextNumber(month);
    const issuedAt = new Date().toISOString();
    const path = `${statement.owner_id}/${month}-${number}.pdf`;
    const pdf = await renderStatementPdf({ ...view, status: "issued", number, issuedAt });
    const { error: uploadError } = await storage.upload(path, pdf, { contentType: "application/pdf", upsert: false });
    if (uploadError) {
      console.error("statement upload failed", uploadError.name);
      return failed;
    }
    const { data: updated, error } = await supabase
      .from("statements")
      .update({ status: "issued", number, pdf_path: path, issued_at: issuedAt, issued_by: admin.id })
      .eq("id", id)
      .eq("status", "draft")
      .select("id");
    if (!error && updated && updated.length === 1) {
      const emailed = await emailOwner(id);
      refresh();
      if (emailed === "sent") return { ok: true, message: `Issued as ${number} and emailed to the owner.` };
      if (emailed === "skipped") return { ok: true, message: `Issued as ${number}. Email isn't set up, so the owner wasn't emailed.` };
      return { ok: true, message: `Issued as ${number}, but the email didn't send. Try "Send email again".` };
    }
    await storage.remove([path]);
    if (error?.code !== "23505") {
      if (error) console.error("issueStatement failed", error.code);
      refresh();
      return error ? failed : { ok: false, message: "This statement has already been issued." };
    }
  }
  return failed;
}

export async function resendStatementEmail(id: string): Promise<FormResult> {
  await requireAdmin();
  const statement = await loadStatement(id);
  if (!statement) return unknown;
  if (statement.status !== "issued") return { ok: false, message: "Only issued statements can be emailed." };
  const emailed = await emailOwner(id);
  refresh();
  if (emailed === "sent") return { ok: true, message: "Email sent." };
  if (emailed === "skipped") return { ok: false, message: "Email isn't set up yet (RESEND_API_KEY), so nothing was sent." };
  return { ok: false, message: "The email didn't send. Please try again." };
}

/** Voids an issued statement so a corrected one can be prepared. The old one stays on record. */
export async function voidStatement(id: string, values: unknown): Promise<FormResult> {
  await requireAdmin();
  const statement = await loadStatement(id);
  if (!statement) return unknown;
  if (statement.status !== "issued") return { ok: false, message: "Only issued statements can be voided." };
  const parsed = voidSchema.safeParse(values);
  if (!parsed.success) return invalid;
  const supabase = await createClient();
  const { error } = await supabase
    .from("statements")
    .update({ status: "void", voided_at: new Date().toISOString(), void_reason: parsed.data.reason })
    .eq("id", id)
    .eq("status", "issued");
  if (error) {
    console.error("voidStatement failed", error.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Statement voided. You can now prepare a corrected one for this month." };
}

export async function saveStatementSettings(values: unknown): Promise<FormResult> {
  const admin = await requireAdmin();
  const parsed = statementSettingsSchema.safeParse(values);
  if (!parsed.success) return invalid;
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("organisations")
    .update({
      gst_registered: v.businessGstRegistered,
      gst_number: v.businessGstNumber,
      gst_rate_bps: v.gstRate,
      flat_rate_credit_bps: v.flatRateCredit,
      statement_footer: v.footer || null,
    })
    .eq("id", admin.organisationId);
  if (error) {
    console.error("saveStatementSettings failed", error.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Statement settings saved. Drafts use them when next refreshed." };
}
