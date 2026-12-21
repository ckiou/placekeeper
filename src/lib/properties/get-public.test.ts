import { describe, expect, it } from "vitest";

import { formatLocation, toPublicProperty } from "./get-public";

process.env.NEXT_PUBLIC_SUPABASE_URL ??= "http://127.0.0.1:54321";

const row = {
  slug: "acacia-bay-lakefront",
  name: "Acacia Bay Lakefront",
  suburb: "Acacia Bay",
  town: "Taupō",
  region: "Taupō",
  bedrooms: 4,
  bathrooms: 2,
  sleeps: 8,
  summary: "Lakefront",
  highlights: ["Lake views"],
  featured: true,
  property_photos: [
    { storage_path: "properties/p/b.webp", alt_text: "Deck", sort_order: 2, is_cover: false },
    { storage_path: "properties/p/a.webp", alt_text: "Lounge", sort_order: 1, is_cover: false },
    { storage_path: "properties/p/c.webp", alt_text: "Lake", sort_order: 3, is_cover: true },
  ],
  channel_listings: [
    { channel: "bookabach", public_url: "https://www.bookabach.co.nz/1", active: true },
    { channel: "airbnb", public_url: "https://www.airbnb.co.nz/rooms/1", active: true },
    { channel: "trademe", public_url: "https://www.trademe.co.nz/1", active: false },
    { channel: "direct", public_url: null, active: true },
  ],
};

describe("toPublicProperty", () => {
  it("puts the cover photo first, then the rest in order", () => {
    const p = toPublicProperty(row);
    expect(p.cover?.alt).toBe("Lake");
    expect(p.photos.map((x) => x.alt)).toEqual(["Lake", "Lounge", "Deck"]);
    expect(p.photos[0].url).toMatch(/\/storage\/v1\/object\/public\/property-photos\/properties\/p\/c\.webp$/);
  });

  it("uses the first photo when none is the cover, and null with no photos", () => {
    const noCover = row.property_photos.map((x) => ({ ...x, is_cover: false }));
    expect(toPublicProperty({ ...row, property_photos: noCover }).cover?.alt).toBe("Lounge");
    expect(toPublicProperty({ ...row, property_photos: [] }).cover).toBeNull();
  });

  it("lists active booking links in a fixed order", () => {
    expect(toPublicProperty(row).links.map((l) => l.label)).toEqual(["Airbnb", "Bookabach"]);
  });
});

describe("formatLocation", () => {
  it("joins suburb and town without repeats", () => {
    expect(formatLocation({ suburb: "Acacia Bay", town: "Taupō", region: "Taupō" })).toBe("Acacia Bay, Taupō");
    expect(formatLocation({ suburb: "Takapuna", town: "Auckland", region: "Auckland" })).toBe("Takapuna, Auckland");
    expect(formatLocation({ suburb: "Taupō", town: "Taupō", region: "Taupō" })).toBe("Taupō");
    expect(formatLocation({ suburb: null, town: null, region: "Auckland" })).toBe("Auckland");
  });
});
