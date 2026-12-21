import type { MetadataRoute } from "next";

import { getPublishedPosts } from "@/lib/content/get-content";
import { publicEnv } from "@/lib/env";
import { buildSitemap } from "@/lib/seo";

/** /sitemap.xml: the public pages and published guides. Publishing a guide refreshes it. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPublishedPosts();
  return buildSitemap(publicEnv.siteUrl, posts);
}
