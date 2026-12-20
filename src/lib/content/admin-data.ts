import "server-only";

import { createClient } from "@/lib/supabase/server";
import { type PageKey, getSectionDef, sections } from "./sections";

export type SectionStatus = "original" | "published" | "draft";

/** JSON with sorted keys, so two copies compare equal whatever order Postgres stored. */
function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
}

export function sectionStatus(row: { draft: unknown; published: unknown } | undefined): SectionStatus {
  if (!row) return "original";
  if (row.published !== null && stableJson(row.draft) === stableJson(row.published)) return "published";
  return "draft";
}

export type AdminSection = {
  key: string;
  status: SectionStatus;
  /** What the editor starts with: the latest draft, or the original text. */
  values: Record<string, unknown>;
};

/** Every section of a page for the editor. Call only after requireAdmin(). */
export async function getAdminSections(page: PageKey): Promise<AdminSection[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("page_sections")
    .select("section_key, draft, published")
    .eq("page", page);
  if (error) throw new Error("Couldn't load the page sections.");
  const rows = new Map(data.map((r) => [r.section_key, r]));

  return Object.keys(sections[page]).map((key) => {
    const def = getSectionDef(page, key)!;
    const row = rows.get(key);
    const draft = row ? def.schema.safeParse(row.draft) : null;
    return {
      key,
      status: sectionStatus(row),
      values: (draft?.success ? draft.data : def.defaults) as Record<string, unknown>,
    };
  });
}

/** Count of sections with unpublished changes, per page. */
export async function getDraftCounts(): Promise<Record<string, number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("page_sections").select("page, draft, published");
  const counts: Record<string, number> = {};
  for (const row of data ?? []) {
    if (sectionStatus(row) === "draft") counts[row.page] = (counts[row.page] ?? 0) + 1;
  }
  return counts;
}
