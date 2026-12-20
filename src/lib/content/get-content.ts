import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { draftMode } from "next/headers";

import { publicEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/server";
import type { PostRegion, PublicPost } from "./posts";
import { type PageContent, type PageKey, resolvePageContent } from "./sections";
import { defaultSiteSettings, type SiteSettings, siteSettingsSchema, toSiteSettings } from "./settings";

/**
 * The website's reads from the CMS.
 *
 * Normal visitors get the PUBLISHED content, cached until an admin publishes again
 * (each publish refreshes its cache tag). In Draft Mode, which only an admin can turn
 * on (see /admin/website/preview), the cache is skipped and the latest DRAFT is shown.
 *
 * If the database can't be reached, the site falls back to today's text from
 * src/content/site.ts and only caches that for a few minutes.
 *
 * Version 1 has one organisation, so the public reads don't filter by organisation.
 */

export const contentTags = {
  page: (page: PageKey) => `content:${page}`,
  settings: "settings",
  posts: "posts",
  post: (slug: string) => `post:${slug}`,
} as const;

export async function getPageContent<P extends PageKey>(page: P): Promise<PageContent<P>> {
  "use cache";
  cacheTag(contentTags.page(page));

  const { isEnabled: preview } = await draftMode();
  try {
    const stored: Record<string, unknown> = {};
    if (preview) {
      // Admin preview: the latest draft of every section.
      const { data, error } = await createAdminClient()
        .from("page_sections")
        .select("section_key, draft")
        .eq("page", page);
      if (error) throw error;
      for (const row of data) stored[row.section_key] = row.draft;
    } else {
      const { data, error } = await createPublicClient()
        .from("published_page_sections")
        .select("section_key, published")
        .eq("page", page);
      if (error) throw error;
      for (const row of data) if (row.section_key) stored[row.section_key] = row.published;
    }
    cacheLife("days");
    return resolvePageContent(page, stored);
  } catch (error) {
    console.error(`Couldn't load the ${page} page content; showing the defaults.`, errorMessage(error));
    cacheLife("minutes");
    return resolvePageContent(page, {});
  }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(contentTags.settings);

  try {
    const { data, error } = await createPublicClient()
      .from("site_settings")
      .select("contact_email, contact_phone, office_hours, tagline")
      .order("created_at")
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    cacheLife("days");
    if (!data) return toSiteSettings(defaultSiteSettings, true);

    const parsed = siteSettingsSchema.safeParse({
      contactEmail: data.contact_email ?? defaultSiteSettings.contactEmail,
      contactPhone: data.contact_phone ?? defaultSiteSettings.contactPhone,
      officeHours: data.office_hours ?? defaultSiteSettings.officeHours,
      tagline: data.tagline ?? defaultSiteSettings.tagline,
    });
    return parsed.success ? toSiteSettings(parsed.data, false) : toSiteSettings(defaultSiteSettings, true);
  } catch (error) {
    console.error("Couldn't load the contact details; showing the defaults.", errorMessage(error));
    cacheLife("minutes");
    return toSiteSettings(defaultSiteSettings, true);
  }
}

const postColumns =
  "slug, title, excerpt, body_markdown, cover_image_path, cover_image_alt, region, published_at, seo_title, seo_description";

type PostRow = {
  slug: string;
  title: string;
  excerpt: string | null;
  body_markdown: string;
  cover_image_path: string | null;
  cover_image_alt: string | null;
  region: string | null;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
};

function toPublicPost(row: PostRow): PublicPost {
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    bodyMarkdown: row.body_markdown,
    coverImageUrl: row.cover_image_path ? mediaUrl(row.cover_image_path) : null,
    coverImageAlt: row.cover_image_alt,
    region: row.region as PostRegion | null,
    // A draft shown in preview has no publish date yet.
    publishedAt: row.published_at ?? new Date(0).toISOString(),
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
  };
}

/** Public URL of a file in the `site-media` bucket. */
export function mediaUrl(path: string): string {
  return `${publicEnv.supabaseUrl}/storage/v1/object/public/site-media/${path}`;
}

/** Published posts, newest first. Scheduled posts appear within the hour. */
export async function getPublishedPosts(): Promise<PublicPost[]> {
  "use cache";
  cacheTag(contentTags.posts);

  try {
    const { data, error } = await createPublicClient()
      .from("posts")
      .select(postColumns)
      .order("published_at", { ascending: false })
      .limit(100);
    if (error) throw error;
    cacheLife("hours");
    return data.map(toPublicPost);
  } catch (error) {
    console.error("Couldn't load the guides.", errorMessage(error));
    cacheLife("minutes");
    return [];
  }
}

/** One post by its web address: published only, or also drafts in admin preview. */
export async function getPost(slug: string): Promise<PublicPost | null> {
  "use cache";
  cacheTag(contentTags.posts, contentTags.post(slug));

  const { isEnabled: preview } = await draftMode();
  try {
    const client = preview ? createAdminClient() : createPublicClient();
    const { data, error } = await client.from("posts").select(postColumns).eq("slug", slug).maybeSingle();
    if (error) throw error;
    cacheLife("hours");
    return data ? toPublicPost(data) : null;
  } catch (error) {
    console.error(`Couldn't load the guide "${slug}".`, errorMessage(error));
    cacheLife("minutes");
    return null;
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String(error.message) : String(error);
}
