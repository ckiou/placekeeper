import { z } from "zod";

/** Blog and guide posts (table `posts`). Shared by the admin editor and the save action. */

export const postRegions = ["Auckland", "Taupō"] as const;
export type PostRegion = (typeof postRegions)[number];

export const MAX_COVER_BYTES = 5 * 1024 * 1024;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .transform((v) => (v === "" ? null : v))
    .nullable();

const postFields = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(150, "Keep it under 150 characters."),
  slug: z
    .string()
    .trim()
    .min(1, "Enter a web address.")
    .max(100, "Keep it under 100 characters.")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lower-case letters, numbers and single hyphens only."),
  excerpt: optionalText(300),
  bodyMarkdown: z.string().max(50000, "The article is too long (50,000 characters at most)."),
  coverImagePath: z
    .string()
    .regex(/^posts\/[a-zA-Z0-9-]+\.(webp|jpg|png)$/, "Upload the cover image again.")
    .nullable(),
  coverImageAlt: optionalText(200),
  status: z.enum(["draft", "published"]),
  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
});

const coverNeedsAlt = {
  check: (p: { coverImagePath: string | null; coverImageAlt: string | null }) => !p.coverImagePath || !!p.coverImageAlt,
  params: { path: ["coverImageAlt"], message: "Describe the cover image for people who can't see it." },
};

/** What the save action accepts. */
export const postSchema = postFields
  .extend({
    region: z.enum(postRegions).nullable(),
    /** ISO date-time. Null means "now" when publishing. */
    publishedAt: z.iso.datetime({ offset: true }).nullable(),
  })
  .refine(coverNeedsAlt.check, coverNeedsAlt.params);

/**
 * What the editor form holds: the region as text ("" = all regions) and the publish
 * date as typed in NZ time ("" = now).
 */
export const postFormSchema = postFields
  .extend({
    region: z.enum(["", ...postRegions]),
    publishedAtLocal: z
      .string()
      .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v), "Enter a date and time, or leave it empty."),
  })
  .refine(coverNeedsAlt.check, coverNeedsAlt.params);

export type PostFormInput = z.input<typeof postFormSchema>;

export type PostInput = z.input<typeof postSchema>;
export type PostValues = z.output<typeof postSchema>;

/** "Best walks near Taupō!" -> "best-walks-near-taupo". */
export function slugify(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/, "");
}

/** slugify() for text still being typed: keeps one hyphen at the end, so the next word can follow it. */
export function slugifyTyping(text: string): string {
  const slug = slugify(text);
  return slug && slug.length < 100 && /[^\p{L}\p{N}\p{M}]$/u.test(text) ? `${slug}-` : slug;
}

/** A published post as the website shows it. */
export type PublicPost = {
  slug: string;
  title: string;
  excerpt: string | null;
  bodyMarkdown: string;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  region: PostRegion | null;
  publishedAt: string;
  seoTitle: string | null;
  seoDescription: string | null;
};

/** How a post shows in the admin list: published with a future date is "scheduled". */
export function postState(
  status: "draft" | "published",
  publishedAt: string | null,
  now: Date = new Date(),
): "draft" | "published" | "scheduled" {
  if (status === "draft") return "draft";
  return publishedAt && new Date(publishedAt).getTime() > now.getTime() ? "scheduled" : "published";
}
