"use server";

import { refresh } from "next/cache";

import { requireOwner } from "@/lib/auth/dal";
import { encryptSecret, secretContext } from "@/lib/crypto/secret";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FormResult } from "@/lib/validation/auth";
import { ownerSelfDetailsSchema, ownerSelfPayoutSchema } from "@/lib/validation/owners";
import { getMyMaskedPayout, type MaskedPayout } from "./portal-data";

/**
 * The owner's own changes in their portal. Each action checks the owner again (Data
 * Access Layer) and only ever touches the signed-in owner's own rows.
 */

const failed: FormResult = { ok: false, message: "That didn't save. Please try again." };

/** Your name and phone number (your login's profile; RLS lets you change only your own). */
export async function saveMyDetails(values: unknown): Promise<FormResult> {
  const owner = await requireOwner();
  const parsed = ownerSelfDetailsSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: "Some fields need fixing first." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("id", owner.id)
    .select("id");
  if (error || data.length !== 1) {
    console.error("saveMyDetails failed", error?.code ?? "no row");
    return failed;
  }
  refresh();
  return { ok: true, message: "Saved." };
}

/**
 * Saves a new bank account and/or IRD number for the signed-in owner. Blank fields keep
 * what's saved. Encrypted before saving; the reply carries only masked values.
 */
export async function saveMyPayout(values: unknown): Promise<FormResult & { masked?: MaskedPayout }> {
  const owner = await requireOwner();
  const parsed = ownerSelfPayoutSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Some fields need fixing first." };

  const changes: { bank_account_encrypted?: string; ird_number_encrypted?: string } = {};
  try {
    if (parsed.data.bankAccount) {
      changes.bank_account_encrypted = encryptSecret(parsed.data.bankAccount, secretContext.bankAccount(owner.ownerId));
    }
    if (parsed.data.irdNumber) {
      changes.ird_number_encrypted = encryptSecret(parsed.data.irdNumber, secretContext.irdNumber(owner.ownerId));
    }
  } catch {
    console.error("saveMyPayout: encryption key missing or invalid");
    return { ok: false, message: "We can't save these right now. Please try again later or contact us." };
  }

  // The owner can't write this table themselves (RLS): the secret-key client writes only
  // their own row, after requireOwner() above.
  const { error } = await createAdminClient()
    .from("owner_private_details")
    .upsert({ owner_id: owner.ownerId, organisation_id: owner.organisationId, ...changes }, { onConflict: "owner_id" });
  if (error) {
    console.error("saveMyPayout failed", error.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Saved securely. We'll use these for your payouts.", masked: await getMyMaskedPayout() };
}
