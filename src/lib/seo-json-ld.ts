import { site } from "@/content/site";
import type { SiteSettings } from "@/lib/content/settings";

/**
 * schema.org "LocalBusiness" details for search engines, from the CMS contact details.
 * None while the contact details are still the placeholders: wrong details in search
 * results would be worse than none.
 */
export function localBusinessJsonLd(settings: SiteSettings, siteUrl: string): string | null {
  if (settings.isPlaceholder) return null;
  const data = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: site.name,
    description: site.description,
    url: siteUrl,
    email: settings.contactEmail,
    telephone: settings.phoneHref.replace(/^tel:/, ""),
    areaServed: ["Taupō", "Auckland", "Waiheke Island"].map((name) => ({ "@type": "Place", name })),
  };
  // Escape "<" so the JSON can't close the <script> tag it sits in.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
