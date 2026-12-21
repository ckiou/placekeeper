"use server";

import { refresh } from "next/cache";

import { requireAdmin } from "@/lib/auth/dal";
import { decryptOptional, encryptOptional, secretContext } from "@/lib/crypto/secret";
import { publicEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient, createPublicClient } from "@/lib/supabase/server";
import type { FormResult } from "@/lib/validation/auth";
import { ownerDetailsSchema, ownerPayoutSchema, type OwnerPayoutInput } from "@/lib/validation/owners";
import { idSchema } from "@/lib/validation/properties";

/**
 * Admin Server Actions for owners. Each checks the admin again, and writes with the
 * signed-in client (RLS on). Only the invite uses the secret key, for Supabase Auth's
 * admin API. Bank accounts and IRD numbers are encrypted here and never logged.
 */

const failed: FormResult = { ok: false, message: "That didn't save. Please try again." };
const invalid: FormResult = { ok: false, message: "Some fields need fixing first." };
const unknown: FormResult = { ok: false, message: "Unknown owner." };
const emailTaken: FormResult = { ok: false, message: "Another owner already uses that email." };

export type CreateOwnerResult = FormResult & { id?: string };

export async function createOwner(values: unknown): Promise<CreateOwnerResult> {
  const admin = await requireAdmin();
  const parsed = ownerDetailsSchema.safeParse(values);
  if (!parsed.success) return invalid;
  const d = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("owners")
    .insert({
      organisation_id: admin.organisationId,
      display_name: d.displayName,
      legal_name: d.legalName,
      email: d.email,
      phone: d.phone,
      gst_registered: d.gstRegistered,
    })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") return emailTaken;
    console.error("createOwner failed", error.code);
    return failed;
  }
  return { ok: true, message: "Owner added.", id: data.id };
}

export async function saveOwnerDetails(id: string, values: unknown): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknown;
  const parsed = ownerDetailsSchema.safeParse(values);
  if (!parsed.success) return invalid;
  const d = parsed.data;

  const supabase = await createClient();
  const { data: before } = await supabase.from("owners").select("email, profile_id").eq("id", id).maybeSingle();
  if (!before) return unknown;
  // The login email changes through Supabase Auth, not here.
  if (before.profile_id && before.email.toLowerCase() !== d.email) {
    return {
      ok: false,
      message: "This owner already has a portal login, so their email can't be changed here. Ask us to change the login email.",
    };
  }
  const { error } = await supabase
    .from("owners")
    .update({ display_name: d.displayName, legal_name: d.legalName, email: d.email, phone: d.phone, gst_registered: d.gstRegistered })
    .eq("id", id);
  if (error) {
    if (error.code === "23505") return emailTaken;
    console.error("saveOwnerDetails failed", error.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Saved." };
}

/** Decrypts the owner's payout details for the admin who asked to see them. */
export async function revealOwnerPayout(id: string): Promise<FormResult & { values?: OwnerPayoutInput }> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknown;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("owner_private_details")
    .select("bank_account_encrypted, ird_number_encrypted, gst_number")
    .eq("owner_id", id)
    .maybeSingle();
  if (error) return { ok: false, message: "Couldn't load the payout details." };
  return {
    ok: true,
    values: {
      bankAccount: decryptOptional(data?.bank_account_encrypted, secretContext.bankAccount(id)) ?? "",
      irdNumber: decryptOptional(data?.ird_number_encrypted, secretContext.irdNumber(id)) ?? "",
      gstNumber: data?.gst_number ?? "",
    },
  };
}

export async function saveOwnerPayout(id: string, values: unknown): Promise<FormResult> {
  const admin = await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknown;
  const parsed = ownerPayoutSchema.safeParse(values);
  if (!parsed.success) return invalid;

  let row;
  try {
    row = {
      owner_id: id,
      organisation_id: admin.organisationId,
      bank_account_encrypted: encryptOptional(parsed.data.bankAccount, secretContext.bankAccount(id)),
      ird_number_encrypted: encryptOptional(parsed.data.irdNumber, secretContext.irdNumber(id)),
      gst_number: parsed.data.gstNumber,
    };
  } catch {
    console.error("saveOwnerPayout: encryption key missing or invalid");
    return { ok: false, message: "Payout details can't be saved until the encryption key is set up (see README)." };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("owner_private_details").upsert(row, { onConflict: "owner_id" });
  if (error) {
    console.error("saveOwnerPayout failed", error.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Payout details saved (encrypted)." };
}

/**
 * Sends the owner a portal invite by email, or a login link if they've already used
 * their invite. The invite creates their login; its app_metadata (set only here, with
 * the secret key) gives it the owner role and links it to this owner, through the
 * handle_new_user trigger.
 */
export async function inviteOwner(id: string): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknown;

  // Read with RLS first: the admin must be allowed to see this owner.
  const supabase = await createClient();
  const { data: owner } = await supabase
    .from("owners")
    .select("id, email, display_name, profile_id, organisation_id")
    .eq("id", id)
    .maybeSingle();
  if (!owner) return unknown;

  const auth = createAdminClient().auth.admin;

  if (owner.profile_id) {
    const { data: existing } = await auth.getUserById(owner.profile_id);
    if (existing.user?.email_confirmed_at || existing.user?.last_sign_in_at) {
      // Already active: a normal login link (the same email as the owner login page sends).
      const { error } = await createPublicClient().auth.signInWithOtp({
        email: owner.email,
        options: { shouldCreateUser: false, emailRedirectTo: `${publicEnv.siteUrl}/auth/confirm` },
      });
      if (error) {
        console.error("inviteOwner login link failed", { code: error.code, status: error.status });
        return error.status === 429
          ? { ok: false, message: "Too many emails were sent. Please wait a few minutes and try again." }
          : { ok: false, message: "The login link didn't send. Please try again." };
      }
      return { ok: true, message: `Login link sent to ${owner.email}.` };
    }
  }

  // New or not yet accepted: (re)send the invite.
  const { data: invited, error } = await auth.inviteUserByEmail(owner.email, {
    redirectTo: `${publicEnv.siteUrl}/auth/confirm`,
    data: { full_name: owner.display_name },
  });
  if (error || !invited.user) {
    console.error("inviteOwner failed", { code: error?.code, status: error?.status });
    if (error?.code === "email_exists") {
      return { ok: false, message: "There's already a login with this email that isn't linked to this owner. Contact support." };
    }
    return error?.status === 429
      ? { ok: false, message: "Too many emails were sent. Please wait a few minutes and try again." }
      : { ok: false, message: "The invite didn't send. Please try again." };
  }

  // A login already linked to someone else (e.g. an admin) must never become this owner's.
  const existingRole = invited.user.app_metadata?.role as string | undefined;
  const existingOwner = invited.user.app_metadata?.owner_id as string | undefined;
  if ((existingRole && existingRole !== "owner") || (existingOwner && existingOwner !== owner.id)) {
    return { ok: false, message: "That email already belongs to another PlaceKeeper login. Use a different email." };
  }

  const { error: metaError } = await auth.updateUserById(invited.user.id, {
    app_metadata: { role: "owner", owner_id: owner.id, organisation_id: owner.organisation_id },
  });
  if (metaError) {
    console.error("inviteOwner role failed", { code: metaError.code, status: metaError.status });
    return { ok: false, message: "The invite was sent, but the login wasn't set up. Please send it again." };
  }

  const { error: stampError } = await supabase.from("owners").update({ invited_at: new Date().toISOString() }).eq("id", id);
  if (stampError) console.error("inviteOwner invited_at failed", stampError.code);

  refresh();
  return { ok: true, message: `Invite sent to ${owner.email}. The link works once and expires in one hour; you can send another any time.` };
}
