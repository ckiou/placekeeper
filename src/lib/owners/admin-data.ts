import "server-only";

import { decryptOptional, secretContext } from "@/lib/crypto/secret";
import { formatTimestampDateNZ } from "@/lib/format";
import { maskSecret } from "@/lib/mask";
import { createClient } from "@/lib/supabase/server";
import { portalStatus, type PortalStatus } from "@/lib/validation/owners";

/** Admin reads of owners (RLS: admins only). Payout details leave here masked only. */

export function statusLabel(status: PortalStatus): string {
  if (status.kind === "active") return "Active";
  if (status.kind === "invited") return status.invitedAt ? `Invited ${formatTimestampDateNZ(status.invitedAt)}` : "Invited";
  return "Not invited";
}

async function loginStatuses() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("owner_login_status");
  return new Map((data ?? []).map((s) => [s.owner_id, s]));
}

export async function getOwnersForAdmin() {
  const supabase = await createClient();
  const [{ data, error }, logins] = await Promise.all([
    supabase
      .from("owners")
      .select("id, display_name, email, gst_registered, profile_id, invited_at, property_owners(properties(name, archived_at))")
      .order("display_name")
      .limit(500),
    loginStatuses(),
  ]);
  if (error) throw new Error("Couldn't load the owners.");
  return data.map((o) => {
    const login = logins.get(o.id);
    const status = portalStatus({
      hasLogin: !!o.profile_id,
      invitedAt: o.invited_at,
      confirmedAt: login?.confirmed_at ?? null,
      lastSignInAt: login?.last_sign_in_at ?? null,
    });
    return {
      id: o.id,
      name: o.display_name,
      email: o.email,
      gstRegistered: o.gst_registered,
      properties: o.property_owners
        .map((po) => po.properties)
        .filter((p) => p && !p.archived_at)
        .map((p) => p!.name)
        .join(", "),
      status: statusLabel(status),
    };
  });
}

export async function getOwnerForAdmin(id: string) {
  const supabase = await createClient();
  const [{ data: o }, { data: secrets }, logins] = await Promise.all([
    supabase
      .from("owners")
      .select(
        "id, display_name, legal_name, email, phone, gst_registered, profile_id, invited_at, " +
          "property_owners(share_bps, properties(id, name, archived_at))",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("owner_private_details")
      .select("bank_account_encrypted, ird_number_encrypted, gst_number")
      .eq("owner_id", id)
      .maybeSingle(),
    loginStatuses(),
  ]);
  if (!o) return null;
  const row = o as unknown as OwnerRow;
  const login = logins.get(id);
  const status = portalStatus({
    hasLogin: !!row.profile_id,
    invitedAt: row.invited_at,
    confirmedAt: login?.confirmed_at ?? null,
    lastSignInAt: login?.last_sign_in_at ?? null,
  });

  return {
    id: row.id,
    name: row.display_name,
    hasLogin: !!row.profile_id,
    status,
    statusLabel: statusLabel(status),
    lastSignInAt: login?.last_sign_in_at ?? null,
    details: {
      displayName: row.display_name,
      legalName: row.legal_name ?? "",
      email: row.email,
      phone: row.phone ?? "",
      gstRegistered: row.gst_registered,
    },
    masked: {
      bankAccount: maskSecret(decryptOptional(secrets?.bank_account_encrypted, secretContext.bankAccount(id))),
      irdNumber: maskSecret(decryptOptional(secrets?.ird_number_encrypted, secretContext.irdNumber(id))),
      gstNumber: secrets?.gst_number ?? null,
    },
    properties: row.property_owners
      .filter((po) => po.properties)
      .map((po) => ({ id: po.properties!.id, name: po.properties!.name, archived: !!po.properties!.archived_at, shareBps: po.share_bps })),
  };
}

type OwnerRow = {
  id: string;
  display_name: string;
  legal_name: string | null;
  email: string;
  phone: string | null;
  gst_registered: boolean;
  profile_id: string | null;
  invited_at: string | null;
  property_owners: { share_bps: number; properties: { id: string; name: string; archived_at: string | null } | null }[];
};
