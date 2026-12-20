import { z } from "zod";

/** Blog and guide posts (table `posts`). Shared by the admin editor and the save action. */

export const postRegions = ["Taupō", "Auckland"] as const;
export type PostRegion = (typeof postRegions)[number];

export const MAX_COVER_BYTES = 5 * 1024 * 1024;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .transform((v) => (v === "" ? null : v))
    .nullable();

export const postSchema = z
  .object({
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
    region: z.enum(postRegions).nullable(),
    status: z.enum(["draft", "published"]),
    /** ISO date-time. Empty means "now" when publishing. */
    publishedAt: z.iso.datetime({ offset: true }).nullable(),
    seoTitle: optionalText(70),
    seoDescription: optionalText(160),
  })
  .refine((p) => !p.coverImagePath || p.coverImageAlt, {
    path: ["coverImageAlt"],
    message: "Describe the cover image for people who can't see it.",
  });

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
