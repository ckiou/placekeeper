import type { MetadataRoute } from "next";

import { publicEnv } from "@/lib/env";
import { buildRobots, isIndexingEnabled } from "@/lib/seo";

/** /robots.txt: blocks search engines until SITE_INDEXING=on (see src/lib/seo.ts). */
export default function robots(): MetadataRoute.Robots {
  return buildRobots(isIndexingEnabled(), publicEnv.siteUrl);
}
