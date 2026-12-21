import "server-only";

import { createClient } from "@/lib/supabase/server";
import { bpsToPercent } from "@/lib/validation/properties";

import { getMonthStatements, type StatementSummary } from "./data";
import { getOrganisationSettings, ownerMonthBookings, ownersWithStays } from "./drafts";

/** Admin reads for statements (RLS: admins only). */

export type MissingAmounts = { bookingId: string; label: string };

export type OwnerMonthRow = {
  ownerId: string;
  ownerName: string;
  /** The current (non-void) statement, if one has been prepared. */
  statement: StatementSummary | null;
  voided: StatementSummary[];
  stays: number;
  missing: MissingAmounts[];
};

/** Every owner with a stay checking out in the month, or a statement for it. */
export async function getMonthOverview(month: string): Promise<OwnerMonthRow[]> {
  const supabase = await createClient();
  const [ownerIds, statements] = await Promise.all([ownersWithStays(supabase, month), getMonthStatements(month)]);
  const ids = [...new Set([...ownerIds, ...statements.map((s) => s.ownerId)])];
  if (ids.length === 0) return [];
  const { data: owners } = await supabase.from("owners").select("id, display_name").in("id", ids);
  const names = new Map((owners ?? []).map((o) => [o.id, o.display_name]));

  const rows = await Promise.all(
    ids.map(async (ownerId): Promise<OwnerMonthRow> => {
      const own = statements.filter((s) => s.ownerId === ownerId);
      const current = own.find((s) => s.status !== "void") ?? null;
      // Issued statements are fixed, so only open months need the bookings checked.
      const bookings = current?.status === "issued" ? [] : await ownerMonthBookings(supabase, ownerId, month);
      return {
        ownerId,
        ownerName: names.get(ownerId) ?? current?.ownerName ?? own[0]?.ownerName ?? "Owner",
        statement: current,
        voided: own.filter((s) => s.status === "void"),
        stays: current?.status === "issued" ? current.stays : bookings.length,
        missing: bookings
          .filter((b) => b.amounts === null)
          .map((b) => ({ bookingId: b.bookingId, label: `${b.propertyName}, ${b.guest ?? "guest"} (${b.channel})` })),
      };
    }),
  );
  return rows.sort((a, b) => a.ownerName.localeCompare(b.ownerName, "en-NZ"));
}

/** Owners with stays last month whose statement isn't issued yet (dashboard). */
export async function countStatementsToIssue(month: string): Promise<number> {
  const supabase = await createClient();
  const [ownerIds, statements] = await Promise.all([ownersWithStays(supabase, month), getMonthStatements(month)]);
  const issued = new Set(statements.filter((s) => s.status === "issued").map((s) => s.ownerId));
  return ownerIds.filter((id) => !issued.has(id)).length;
}

export type StatementSettingsValues = {
  businessGstRegistered: boolean;
  businessGstNumber: string;
  gstRate: string;
  flatRateCredit: string;
  footer: string;
};

export async function getStatementSettingsValues(organisationId: string): Promise<StatementSettingsValues> {
  const s = await getOrganisationSettings(await createClient(), organisationId);
  return {
    businessGstRegistered: s.businessGstRegistered,
    businessGstNumber: s.businessGstNumber ?? "",
    gstRate: bpsToPercent(s.gstRateBps),
    flatRateCredit: bpsToPercent(s.flatRateCreditBps),
    footer: s.footer ?? "",
  };
}

/** The owner's properties, for the adjustment form. */
export async function getOwnerPropertyOptions(ownerId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("property_owners").select("property_id, properties(name)").eq("owner_id", ownerId);
  return (data ?? [])
    .map((r) => ({ id: r.property_id, name: (r.properties as unknown as { name: string }).name }))
    .sort((a, b) => a.name.localeCompare(b.name, "en-NZ"));
}

/** What stops a draft being issued: stays without amounts and properties without a fee. */
export async function getDraftChecks(ownerId: string, month: string) {
  const bookings = await ownerMonthBookings(await createClient(), ownerId, month);
  return {
    missing: bookings
      .filter((b) => b.amounts === null)
      .map((b) => ({ bookingId: b.bookingId, label: `${b.propertyName}, ${b.guest ?? "guest"} (${b.channel})` })),
    missingFee: [...new Set(bookings.filter((b) => b.managementFeeBps === null).map((b) => b.propertyName))],
  };
}
