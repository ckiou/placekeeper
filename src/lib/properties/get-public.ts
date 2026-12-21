import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { createPublicClient } from "@/lib/supabase/server";
import type { ListingChannel } from "@/lib/validation/properties";
import { listingChannelInfo, listingChannels } from "@/lib/validation/properties";
import { propertyPhotoUrl, propertyTags } from "./photos";

/**
 * The website's reads of properties: only those shown on the website and not archived
 * (RLS enforces this too), with their photos and active booking links. Only
 * website-safe columns: the public can't read addresses or fees at all.
 *
 * Cached until an admin changes a property (each save refreshes the `properties` tag).
 */

export type PublicPhoto = { url: string; alt: string };
export type PublicLink = { channel: ListingChannel; label: string; url: string };

export type PublicProperty = {
  slug: string;
  name: string;
  location: string;
  region: "Taupō" | "Auckland";
  bedrooms: number | null;
  bathrooms: number | null;
  sleeps: number | null;
  summary: string | null;
  highlights: string[];
  featured: boolean;
  cover: PublicPhoto | null;
  photos: PublicPhoto[];
  links: PublicLink[];
};

const columns =
  "slug, name, suburb, town, region, bedrooms, bathrooms, sleeps, summary, highlights, featured, " +
  "property_photos(storage_path, alt_text, sort_order, is_cover), channel_listings(channel, public_url, active)";

type Row = {
  slug: string;
  name: string;
  suburb: string | null;
  town: string | null;
  region: string;
  bedrooms: number | null;
  bathrooms: number | null;
  sleeps: number | null;
  summary: string | null;
  highlights: string[];
  featured: boolean;
  property_photos: { storage_path: string; alt_text: string; sort_order: number; is_cover: boolean }[];
  channel_listings: { channel: string; public_url: string | null; active: boolean }[];
};

/** "Acacia Bay, Taupō"; just the town or region when that's all there is. */
export function formatLocation(p: { suburb: string | null; town: string | null; region: string }): string {
  const parts = [p.suburb, p.town].filter((x): x is string => !!x);
  const unique = parts.filter((x, i) => parts.indexOf(x) === i);
  return unique.length > 0 ? unique.join(", ") : p.region;
}

export function toPublicProperty(row: Row): PublicProperty {
  const photos = [...row.property_photos]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((p) => ({ url: propertyPhotoUrl(p.storage_path), alt: p.alt_text, isCover: p.is_cover }));
  const cover = photos.find((p) => p.isCover) ?? photos[0] ?? null;
  const links = listingChannels.flatMap((channel) => {
    const listing = row.channel_listings.find((l) => l.channel === channel && l.active && l.public_url);
    return listing ? [{ channel, label: listingChannelInfo[channel].label, url: listing.public_url! }] : [];
  });
  return {
    slug: row.slug,
    name: row.name,
    location: formatLocation(row),
    region: row.region as PublicProperty["region"],
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    sleeps: row.sleeps,
    summary: row.summary,
    highlights: row.highlights,
    featured: row.featured,
    cover: cover ? { url: cover.url, alt: cover.alt } : null,
    // The cover first, then the rest in order.
    photos: (cover ? [cover, ...photos.filter((p) => p !== cover)] : photos).map(({ url, alt }) => ({ url, alt })),
    links,
  };
}

/** Every property on the website, by name. */
export async function getListedProperties(): Promise<PublicProperty[]> {
  "use cache";
  cacheTag(propertyTags.all);
  try {
    const { data, error } = await createPublicClient()
      .from("properties")
      .select(columns)
      .eq("show_on_website", true)
      .is("archived_at", null)
      .order("name")
      .limit(200);
    if (error) throw error;
    cacheLife("days");
    return (data as unknown as Row[]).map(toPublicProperty);
  } catch (error) {
    console.error("Couldn't load the properties.", error instanceof Error ? error.message : (error as { code?: string })?.code);
    cacheLife("minutes");
    return [];
  }
}

/** One property on the website by its web address, or null. */
export async function getListedProperty(slug: string): Promise<PublicProperty | null> {
  "use cache";
  cacheTag(propertyTags.all, propertyTags.one(slug));
  try {
    const { data, error } = await createPublicClient()
      .from("properties")
      .select(columns)
      .eq("slug", slug)
      .eq("show_on_website", true)
      .is("archived_at", null)
      .maybeSingle();
    if (error) throw error;
    cacheLife("days");
    return data ? toPublicProperty(data as unknown as Row) : null;
  } catch (error) {
    console.error("Couldn't load a property.", error instanceof Error ? error.message : (error as { code?: string })?.code);
    cacheLife("minutes");
    return null;
  }
}
