import { getSiteSettings } from "@/lib/content/get-content";
import { publicEnv } from "@/lib/env";
import { localBusinessJsonLd } from "@/lib/seo-json-ld";

/** Business details for search engines (home and contact pages). */
export async function LocalBusinessJsonLd() {
  const json = localBusinessJsonLd(await getSiteSettings(), publicEnv.siteUrl);
  if (!json) return null;
  // The JSON is built from validated CMS fields and escaped in localBusinessJsonLd().
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
