import "server-only";

import { requireOwner } from "@/lib/auth/dal";
import { decryptOptional, secretContext } from "@/lib/crypto/secret";
import { maskSecret } from "@/lib/mask";
import { createAdminClient } from "@/lib/supabase/admin";

export type MaskedPayout = { bankAccount: string | null; irdNumber: string | null };

/** Your bank account and IRD number, masked (•••• 1234). Never the full values. */
export async function getMyMaskedPayout(): Promise<MaskedPayout> {
  const owner = await requireOwner();
  // Owners have no direct access to this table (RLS): read only their own row here.
  const { data } = await createAdminClient()
    .from("owner_private_details")
    .select("bank_account_encrypted, ird_number_encrypted")
    .eq("owner_id", owner.ownerId)
    .maybeSingle();
  return {
    bankAccount: maskSecret(decryptOptional(data?.bank_account_encrypted, secretContext.bankAccount(owner.ownerId))),
    irdNumber: maskSecret(decryptOptional(data?.ird_number_encrypted, secretContext.irdNumber(owner.ownerId))),
  };
}

