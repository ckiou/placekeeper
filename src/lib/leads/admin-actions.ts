"use server";

import { refresh } from "next/cache";

import { requireAdmin } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { FormResult } from "@/lib/validation/auth";
import { leadUpdateSchema } from "@/lib/validation/leads";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Saves a lead's status and notes. Checks the admin again and writes with RLS on. */
export async function updateLead(id: string, values: unknown): Promise<FormResult> {
  await requireAdmin();
  if (!uuid.test(id)) return { ok: false, message: "Unknown lead." };
  const parsed = leadUpdateSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: "Some fields need fixing first." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .update({ status: parsed.data.status, admin_notes: parsed.data.adminNotes || null })
    .eq("id", id)
    .select("id");
  if (error || data.length !== 1) {
    console.error("updateLead failed", error?.code ?? "no row");
    return { ok: false, message: "That didn't save. Please try again." };
  }
  // Updates the new-leads count in the navigation.
  refresh();
  return { ok: true, message: "Saved." };
}
