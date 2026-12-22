import "server-only";

import { createClient } from "@/lib/supabase/server";
import { listingChannelInfo, listingChannels } from "@/lib/validation/properties";
import { formatLocation } from "./get-public";
import { propertyPhotoUrl } from "./photos";

/**
 * The owner portal's reads of properties. Row-level security limits every query to the
 * signed-in owner's own properties; access codes (admin only) are never selected.
 */

type PhotoRow = { storage_path: string; alt_text: string; sort_order: number; is_cover: boolean };
type ListingRow = { channel: string; public_url: string | null; active: boolean };

function orderedPhotos(photos: PhotoRow[]) {
  const sorted = [...photos].sort((a, b) => a.sort_order - b.sort_order);
  const cover = sorted.find((p) => p.is_cover) ?? sorted[0];
  return (cover ? [cover, ...sorted.filter((p) => p !== cover)] : []).map((p) => ({
    url: propertyPhotoUrl(p.storage_path),
    alt: p.alt_text,
  }));
}

function activeLinks(listings: ListingRow[]) {
  return listingChannels.flatMap((channel) => {
    const l = listings.find((x) => x.channel === channel && x.active && x.public_url);
    return l ? [{ channel, label: listingChannelInfo[channel].label, url: l.public_url! }] : [];
  });
}

export async function getMyProperties() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .select(
      "id, slug, name, suburb, town, region, show_on_website, property_photos(storage_path, alt_text, sort_order, is_cover), channel_listings(channel, public_url, active)",
    )
    .is("archived_at", null)
    .order("name");
  if (error) throw new Error("Couldn't load your properties.");
  return data.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    region: p.region,
    location: formatLocation(p),
    onWebsite: p.show_on_website,
    cover: orderedPhotos(p.property_photos)[0] ?? null,
    links: activeLinks(p.channel_listings),
  }));
}

export async function getMyProperty(id: string) {
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("properties")
    .select(
      "id, slug, name, address_line, suburb, town, region, bedrooms, bathrooms, sleeps, summary, highlights, show_on_website, " +
        "management_fee_bps, cleaning_fee_cents, cleaning_fee_gst_cents, " +
        "property_owners(owner_id, share_bps), property_photos(storage_path, alt_text, sort_order, is_cover), channel_listings(channel, public_url, active)",
    )
    .eq("id", id)
    .is("archived_at", null)
    .maybeSingle();
  if (!p) return null;
  const row = p as unknown as {
    id: string;
    slug: string;
    name: string;
    address_line: string | null;
    suburb: string | null;
    town: string | null;
    region: string;
    bedrooms: number | null;
    bathrooms: number | null;
    sleeps: number | null;
    summary: string | null;
    highlights: string[];
    show_on_website: boolean;
    management_fee_bps: number | null;
    cleaning_fee_cents: number | null;
    cleaning_fee_gst_cents: number | null;
    property_owners: { owner_id: string; share_bps: number }[];
    property_photos: PhotoRow[];
    channel_listings: ListingRow[];
  };
  return {
    ...row,
    location: formatLocation(row),
    photos: orderedPhotos(row.property_photos),
    links: activeLinks(row.channel_listings),
  };
}
