/**
 * PLACEHOLDER photos from Unsplash (free licence, https://unsplash.com/license), saved in
 * public/sample-photos. They don't show the real homes, so they are always labelled
 * "Sample photo". Only the sample properties in supabase/seed.sql have one: a real property
 * without photos keeps the "photos coming soon" illustration. Uploaded photos always win.
 */
export type SamplePhoto = { url: string; alt: string };

/** Source: https://images.unsplash.com/photo-1600585154340-be6161a56a0c */
export const heroSamplePhoto: SamplePhoto = {
  url: "/sample-photos/home-hero.webp",
  alt: "Sample photo: a modern timber home lit up at dusk",
};

const bySlug = new Map<string, SamplePhoto>([
  // Source: https://images.unsplash.com/photo-1470770841072-f978cf4d019e
  ["acacia-bay-lakefront", { url: "/sample-photos/acacia-bay-lakefront.webp", alt: "Sample photo: a wooden boathouse on a mountain lake" }],
  // Source: https://images.unsplash.com/photo-1518780664697-55e3ad937233
  ["kinloch-family-bach", { url: "/sample-photos/kinloch-family-bach.webp", alt: "Sample photo: a small red cottage on a grassy hill" }],
  // Source: https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8
  ["nukuhau-riverside-cabin", { url: "/sample-photos/nukuhau-riverside-cabin.webp", alt: "Sample photo: a log cabin among tall trees" }],
  // Source: https://images.unsplash.com/photo-1523741543316-beb7fc7023d8
  ["onetangi-vineyard-cottage", { url: "/sample-photos/onetangi-vineyard-cottage.webp", alt: "Sample photo: rows of vines below green hills" }],
  // Source: https://images.unsplash.com/photo-1507525428034-b723cf961d3e
  ["takapuna-beach-apartment", { url: "/sample-photos/takapuna-beach-apartment.webp", alt: "Sample photo: waves on a sandy beach at sunrise" }],
  // Source: https://images.unsplash.com/photo-1502672260266-1c1ef2d93688
  ["ponsonby-garden-studio", { url: "/sample-photos/ponsonby-garden-studio.webp", alt: "Sample photo: a bright living room full of plants" }],
]);

/** The sample photo for a sample property, or null for every other property. */
export function samplePhotoFor(slug: string): SamplePhoto | null {
  return bySlug.get(slug) ?? null;
}
