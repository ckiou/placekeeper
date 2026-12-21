import type { Metadata, MetadataRoute } from "next";

import { site } from "@/content/site";

/**
 * Search engine basics: page metadata, robots.txt and the sitemap.
 *
 * Search engines are kept out until launch: set SITE_INDEXING=on in Vercel's
 * Production environment only (never in Preview), then redeploy.
 */

export function isIndexingEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.SITE_INDEXING === "on";
}

/** Pages that never belong in search results, even after launch. */
export const privatePaths = ["/admin", "/portal", "/login", "/auth"] as const;

export function buildRobots(indexing: boolean, siteUrl: string): MetadataRoute.Robots {
  if (!indexing) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: privatePaths.map((p) => `${p}/`).concat([...privatePaths]) },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}

/** The public pages in the sitemap (guides are added from the CMS). */
export const sitemapPages: { path: string; changeFrequency: "weekly" | "monthly" | "yearly"; priority: number }[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/services", changeFrequency: "monthly", priority: 0.9 },
  { path: "/appraisal", changeFrequency: "monthly", priority: 0.9 },
  { path: "/properties", changeFrequency: "weekly", priority: 0.8 },
  { path: "/about", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
  { path: "/guides", changeFrequency: "weekly", priority: 0.7 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.2 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.2 },
];

export function buildSitemap(
  siteUrl: string,
  guides: { slug: string; publishedAt: string }[],
  properties: { slug: string }[] = [],
): MetadataRoute.Sitemap {
  return [
    ...sitemapPages.map((p) => ({
      url: `${siteUrl}${p.path === "/" ? "" : p.path}`,
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    })),
    ...guides.map((g) => ({
      url: `${siteUrl}/guides/${g.slug}`,
      lastModified: g.publishedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...properties.map((p) => ({
      url: `${siteUrl}/properties/${p.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}

/**
 * The shared sharing picture, drawn by src/app/opengraph-image.tsx. A page that sets its
 * own `openGraph` replaces the file's image (Next.js merges metadata shallowly), so pages
 * name it explicitly. Twitter falls back to the Open Graph image.
 */
export const defaultOgImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "PlaceKeeper: holiday homes looked after in Taupō and Auckland",
} as const;

/** Open Graph defaults, shared by every page (layout and pageMetadata). */
export const openGraphDefaults = {
  siteName: site.name,
  locale: "en_NZ",
  type: "website",
} as const;

/**
 * A website page's metadata: title, description, canonical address and the matching
 * Open Graph and Twitter card text. The shared image comes from src/app/opengraph-image.tsx.
 */
export function pageMetadata({ title, description, path }: { title?: string; description: string; path: string }): Metadata {
  const socialTitle = title ? `${title} | ${site.name}` : `${site.name} | ${site.tagline}`;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: { ...openGraphDefaults, title: socialTitle, description, url: path, images: [defaultOgImage] },
    twitter: { card: "summary_large_image", title: socialTitle, description },
  };
}
