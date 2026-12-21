import type { MetadataRoute } from "next";

import { getPublishedPosts } from "@/lib/content/get-content";
import { publicEnv } from "@/lib/env";
import { getListedProperties } from "@/lib/properties/get-public";
import { buildSitemap } from "@/lib/seo";

/**
 * /sitemap.xml: the public pages, published guides and properties on the website.
 * Publishing a guide or saving a property refreshes it.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, properties] = await Promise.all([getPublishedPosts(), getListedProperties()]);
  return buildSitemap(publicEnv.siteUrl, posts, properties);
}
