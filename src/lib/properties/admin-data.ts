import "server-only";

import { createClient } from "@/lib/supabase/server";
import { bpsToPercent, centsToDollars, listingChannels, type BookingLinksInput, type PropertyDetailsInput } from "@/lib/validation/properties";
import { propertyPhotoUrl } from "./photos";

/**
 * What the admin property editor shows. Read with the signed-in client (RLS: admins
 * only). Access secrets are NOT decrypted here: only whether each one is set.
 */
export async function getPropertyForAdmin(id: string) {
  const supabase = await createClient();
  const [{ data: p }, { data: owners }] = await Promise.all([
    supabase
      .from("properties")
      .select(
        "id, slug, name, address_line, suburb, town, region, bedrooms, bathrooms, sleeps, summary, highlights, show_on_website, featured, " +
          "management_fee_bps, cleaning_fee_cents, cleaning_fee_gst_cents, archived_at, " +
          "property_owners(owner_id, share_bps), channel_listings(channel, public_url, active), " +
          "property_photos(id, storage_path, alt_text, sort_order, is_cover, created_at), " +
          "property_access(door_code_encrypted, wifi_password_encrypted, notes_encrypted)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("owners").select("id, display_name").order("display_name"),
  ]);
  if (!p) return null;
  // The generated types can't follow the long select string.
  const row = p as unknown as PropertyRow;

  const details: PropertyDetailsInput = {
    name: row.name,
    slug: row.slug,
    addressLine: row.address_line ?? "",
    suburb: row.suburb ?? "",
    town: row.town ?? "",
    region: row.region as PropertyDetailsInput["region"],
    bedrooms: row.bedrooms?.toString() ?? "",
    bathrooms: row.bathrooms?.toString() ?? "",
    sleeps: row.sleeps?.toString() ?? "",
    summary: row.summary ?? "",
    highlights: row.highlights.join("\n"),
    showOnWebsite: row.show_on_website,
    featured: row.featured,
  };

  const links = Object.fromEntries(
    listingChannels.map((channel) => {
      const l = row.channel_listings.find((x) => x.channel === channel);
      return [channel, { url: l?.public_url ?? "", active: l ? l.active || !l.public_url : true }];
    }),
  ) as BookingLinksInput;

  const access = Array.isArray(row.property_access) ? row.property_access[0] : row.property_access;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    archived: row.archived_at !== null,
    showOnWebsite: row.show_on_website,
    details,
    fees: {
      managementFeePercent: row.management_fee_bps === null ? "" : bpsToPercent(row.management_fee_bps),
      cleaningFee: row.cleaning_fee_cents === null ? "" : centsToDollars(row.cleaning_fee_cents),
    },
    owners: {
      owners: row.property_owners.map((o) => ({ ownerId: o.owner_id, sharePercent: bpsToPercent(o.share_bps) })),
    },
    ownerOptions: (owners ?? []).map((o) => ({ id: o.id, name: o.display_name })),
    links,
    accessSaved: {
      doorCode: !!access?.door_code_encrypted,
      wifiPassword: !!access?.wifi_password_encrypted,
      notes: !!access?.notes_encrypted,
    },
    photos: [...row.property_photos]
      .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))
      .map((ph) => ({ id: ph.id, url: propertyPhotoUrl(ph.storage_path), alt: ph.alt_text, isCover: ph.is_cover })),
  };
}

type PropertyRow = {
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
  featured: boolean;
  management_fee_bps: number | null;
  cleaning_fee_cents: number | null;
  cleaning_fee_gst_cents: number | null;
  archived_at: string | null;
  property_owners: { owner_id: string; share_bps: number }[];
  channel_listings: { channel: string; public_url: string | null; active: boolean }[];
  property_photos: { id: string; storage_path: string; alt_text: string; sort_order: number; is_cover: boolean; created_at: string }[];
  property_access:
    | { door_code_encrypted: string | null; wifi_password_encrypted: string | null; notes_encrypted: string | null }
    | { door_code_encrypted: string | null; wifi_password_encrypted: string | null; notes_encrypted: string | null }[]
    | null;
};
