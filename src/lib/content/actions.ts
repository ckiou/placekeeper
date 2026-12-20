"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { FormResult } from "@/lib/validation/auth";
import { contentTags } from "./get-content";
import { postSchema, type PostInput } from "./posts";
import { getSectionDef, isPageKey, type PageKey } from "./sections";
import { siteSettingsSchema, type SiteSettingsInput } from "./settings";

/**
 * CMS Server Actions. Each one checks the admin again (Data Access Layer) and writes
 * with the signed-in client, so row-level security applies as well.
 */

const failed: FormResult = { ok: false, message: "That didn't save. Please try again." };


type Parsed = { ok: true; page: PageKey; data: unknown } | { ok: false; error: FormResult };

function parseSection(page: string, sectionKey: string, values: unknown): Parsed {
  const def = getSectionDef(page, sectionKey);
  if (!def || !isPageKey(page)) return { ok: false, error: { ok: false, message: "Unknown section." } };
  const parsed = def.schema.safeParse(values);
  if (!parsed.success) return { ok: false, error: { ok: false, message: "Some fields need fixing first." } };
  return { ok: true, page, data: parsed.data };
}

/** Saves a section's draft. The website doesn't change until it's published. */
export async function saveSectionDraft(page: string, sectionKey: string, values: unknown): Promise<FormResult> {
  const admin = await requireAdmin();
  const parsed = parseSection(page, sectionKey, values);
  if (!parsed.ok) return parsed.error;

  const supabase = await createClient();
  const { error } = await supabase.from("page_sections").upsert(
    {
      organisation_id: admin.organisationId,
      page: parsed.page,
      section_key: sectionKey,
      draft: parsed.data as never,
      updated_by: admin.id,
    },
    { onConflict: "organisation_id,page,section_key" },
  );
  if (error) {
    console.error("saveSectionDraft failed", error.code);
    return failed;
  }
  // Refresh the admin preview of this page.
  updateTag(contentTags.page(parsed.page));
  return { ok: true, message: "Draft saved. The website hasn't changed yet." };
}

/** Saves and publishes a section: the website shows it straight away. */
export async function publishSection(page: string, sectionKey: string, values: unknown): Promise<FormResult> {
  const admin = await requireAdmin();
  const parsed = parseSection(page, sectionKey, values);
  if (!parsed.ok) return parsed.error;

  const supabase = await createClient();
  const { error } = await supabase.from("page_sections").upsert(
    {
      organisation_id: admin.organisationId,
      page: parsed.page,
      section_key: sectionKey,
      draft: parsed.data as never,
      published: parsed.data as never,
      published_at: new Date().toISOString(),
      updated_by: admin.id,
    },
    { onConflict: "organisation_id,page,section_key" },
  );
  if (error) {
    console.error("publishSection failed", error.code);
    return failed;
  }
  updateTag(contentTags.page(parsed.page));
  return { ok: true, message: "Published. The website now shows this." };
}

/**
 * Throws away unpublished changes: back to the published text, or to the original
 * text if the section was never published.
 */
export async function discardSectionDraft(
  page: string,
  sectionKey: string,
): Promise<FormResult & { values?: Record<string, unknown> }> {
  const admin = await requireAdmin();
  const def = getSectionDef(page, sectionKey);
  if (!def || !isPageKey(page)) return { ok: false, message: "Unknown section." };

  const supabase = await createClient();
  const { data: row, error: readError } = await supabase
    .from("page_sections")
    .select("id, published")
    .eq("organisation_id", admin.organisationId)
    .eq("page", page)
    .eq("section_key", sectionKey)
    .maybeSingle();
  if (readError) return failed;

  let restored: unknown = def.defaults;
  if (row) {
    const published = row.published ? def.schema.safeParse(row.published) : null;
    if (published?.success) restored = published.data;
    const { error } = row.published
      ? await supabase.from("page_sections").update({ draft: row.published, updated_by: admin.id }).eq("id", row.id)
      : await supabase.from("page_sections").delete().eq("id", row.id);
    if (error) {
      console.error("discardSectionDraft failed", error.code);
      return failed;
    }
  }
  updateTag(contentTags.page(page));
  return { ok: true, message: "Unpublished changes discarded.", values: restored as Record<string, unknown> };
}

/** Contact details: saved and live straight away. */
export async function saveSiteSettings(values: SiteSettingsInput): Promise<FormResult> {
  const admin = await requireAdmin();
  const parsed = siteSettingsSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: "Some fields need fixing first." };

  const supabase = await createClient();
  const { error } = await supabase.from("site_settings").upsert({
    organisation_id: admin.organisationId,
    contact_email: parsed.data.contactEmail,
    contact_phone: parsed.data.contactPhone,
    office_hours: parsed.data.officeHours,
    tagline: parsed.data.tagline,
    updated_by: admin.id,
  });
  if (error) {
    console.error("saveSiteSettings failed", error.code);
    return failed;
  }
  updateTag(contentTags.settings);
  return { ok: true, message: "Contact details saved. The website now shows them." };
}

export type SavePostResult = FormResult & { id?: string };

/** Creates (no id) or updates a guide post. */
export async function savePost(id: string | null, values: PostInput): Promise<SavePostResult> {
  const admin = await requireAdmin();
  const parsed = postSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: "Some fields need fixing first." };
  const p = parsed.data;

  const supabase = await createClient();

  let oldSlug: string | null = null;
  let oldCover: string | null = null;
  if (id) {
    const { data: existing } = await supabase
      .from("posts")
      .select("slug, cover_image_path")
      .eq("id", id)
      .maybeSingle();
    if (!existing) return { ok: false, message: "That guide no longer exists." };
    oldSlug = existing.slug;
    oldCover = existing.cover_image_path;
  }

  const row = {
    organisation_id: admin.organisationId,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    body_markdown: p.bodyMarkdown,
    cover_image_path: p.coverImagePath,
    cover_image_alt: p.coverImagePath ? p.coverImageAlt : null,
    region: p.region,
    status: p.status,
    // Publishing with no date means "now". Drafts keep any chosen date for later.
    published_at: p.publishedAt ?? (p.status === "published" ? new Date().toISOString() : null),
    seo_title: p.seoTitle,
    seo_description: p.seoDescription,
  };

  const result = id
    ? await supabase.from("posts").update(row).eq("id", id).select("id").single()
    : await supabase.from("posts").insert({ ...row, author_id: admin.id }).select("id").single();

  if (result.error) {
    if (result.error.code === "23505") {
      return { ok: false, message: "Another guide already uses that web address. Choose a different one." };
    }
    console.error("savePost failed", result.error.code);
    return failed;
  }

  // A replaced or removed cover photo is no longer needed.
  if (oldCover && oldCover !== p.coverImagePath) {
    await supabase.storage.from("site-media").remove([oldCover]);
  }

  updateTag(contentTags.posts);
  updateTag(contentTags.post(p.slug));
  if (oldSlug && oldSlug !== p.slug) updateTag(contentTags.post(oldSlug));

  return {
    ok: true,
    id: result.data.id,
    message: p.status === "published" ? "Saved and published." : "Draft saved. It isn't on the website.",
  };
}

export async function deletePost(id: string): Promise<FormResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { data: post } = await supabase.from("posts").select("slug, cover_image_path").eq("id", id).maybeSingle();
  if (!post) return { ok: false, message: "That guide no longer exists." };

  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) {
    console.error("deletePost failed", error.code);
    return failed;
  }
  if (post.cover_image_path) {
    await supabase.storage.from("site-media").remove([post.cover_image_path]);
  }
  updateTag(contentTags.posts);
  updateTag(contentTags.post(post.slug));
  redirect("/admin/website/guides?deleted=1");
}
