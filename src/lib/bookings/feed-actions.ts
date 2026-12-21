"use server";

import { refresh } from "next/cache";

import { requireAdmin } from "@/lib/auth/dal";
import { isFeedUrl } from "@/lib/channels/feed-url";
import { syncFeed, type SyncResult } from "@/lib/channels/sync";
import { feedErrorMessages } from "@/lib/channels/types";
import { createClient } from "@/lib/supabase/server";
import type { FormResult } from "@/lib/validation/auth";
import { idSchema, listingChannelInfo, listingChannels, type ListingChannel } from "@/lib/validation/properties";

/**
 * Admin actions for a property's calendar (iCal) feeds. The feed link is a secret: it's
 * accepted here, stored in the admin-only channel_feeds table and never sent back.
 */

const unknown: FormResult = { ok: false, message: "Unknown property." };

function isChannel(value: unknown): value is ListingChannel {
  return typeof value === "string" && (listingChannels as readonly string[]).includes(value);
}

function describe(result: SyncResult): FormResult {
  if (!result.ok) return { ok: false, message: feedErrorMessages[result.error] };
  const parts = [
    `${result.added} new`,
    result.updated ? `${result.updated} changed` : null,
    result.cancelled ? `${result.cancelled} cancelled` : null,
  ].filter(Boolean);
  return { ok: true, message: `Imported: ${parts.join(", ")}.` };
}

/** The listing row for this property and channel, created if the property has none yet. */
async function listingId(propertyId: string, channel: ListingChannel, organisationId: string) {
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("channel_listings")
    .select("id")
    .eq("property_id", propertyId)
    .eq("channel", channel)
    .maybeSingle();
  if (existing) return existing.id;
  const { data, error } = await supabase
    .from("channel_listings")
    .insert({ organisation_id: organisationId, property_id: propertyId, channel, public_url: null, active: false })
    .select("id")
    .single();
  if (error) {
    console.error("listing insert failed", error.code);
    return null;
  }
  return data.id;
}

/** Saves (or replaces) a channel's calendar link, then imports straight away. */
export async function saveCalendarFeed(propertyId: string, channel: unknown, url: unknown): Promise<FormResult> {
  const admin = await requireAdmin();
  if (!idSchema.safeParse(propertyId).success || !isChannel(channel)) return unknown;
  const link = typeof url === "string" ? url.trim() : "";
  if (link.length > 1000 || !isFeedUrl(channel, link)) {
    return {
      ok: false,
      message: `Paste the calendar (iCal) export link from ${listingChannelInfo[channel].label}. It starts with https://`,
    };
  }

  const supabase = await createClient();
  const { data: property } = await supabase.from("properties").select("id").eq("id", propertyId).maybeSingle();
  if (!property) return unknown;
  const id = await listingId(propertyId, channel, admin.organisationId);
  if (!id) return { ok: false, message: "That didn't save. Please try again." };

  const { error } = await supabase.from("channel_feeds").upsert(
    {
      channel_listing_id: id,
      organisation_id: admin.organisationId,
      provider: "ical",
      ical_url: link,
      last_synced_at: null,
      last_sync_ok: null,
      last_sync_error: null,
      consecutive_failures: 0,
    },
    { onConflict: "channel_listing_id" },
  );
  if (error) {
    console.error("saveCalendarFeed failed", error.code);
    return { ok: false, message: "That didn't save. Please try again." };
  }

  const result = describe(await syncFeed(id));
  refresh();
  return result.ok
    ? { ok: true, message: `Calendar link saved. ${result.message}` }
    : { ok: false, message: `Calendar link saved, but the first import failed: ${result.message}` };
}

/** Stops importing from a channel. Bookings already imported stay. */
export async function removeCalendarFeed(propertyId: string, channel: unknown): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(propertyId).success || !isChannel(channel)) return unknown;
  const supabase = await createClient();
  const { data: listing } = await supabase
    .from("channel_listings")
    .select("id")
    .eq("property_id", propertyId)
    .eq("channel", channel)
    .maybeSingle();
  if (!listing) return { ok: true, message: "No calendar link to remove." };
  const { error } = await supabase
    .from("channel_feeds")
    .update({ provider: "ical", ical_url: null, last_synced_at: null, last_sync_ok: null, last_sync_error: null, consecutive_failures: 0 })
    .eq("channel_listing_id", listing.id);
  if (error) {
    console.error("removeCalendarFeed failed", error.code);
    return { ok: false, message: "That didn't save. Please try again." };
  }
  refresh();
  return { ok: true, message: "Calendar link removed. Bookings already imported are kept." };
}

/** "Sync now" for one channel. */
export async function syncCalendarNow(propertyId: string, channel: unknown): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(propertyId).success || !isChannel(channel)) return unknown;
  const supabase = await createClient();
  const { data: listing } = await supabase
    .from("channel_listings")
    .select("id, channel_feeds(provider, ical_url)")
    .eq("property_id", propertyId)
    .eq("channel", channel)
    .maybeSingle();
  const raw = listing?.channel_feeds;
  const feed = Array.isArray(raw) ? raw[0] : raw;
  if (!listing || !feed || (feed.provider === "ical" && !feed.ical_url)) {
    return { ok: false, message: feedErrorMessages.no_url };
  }
  const result = describe(await syncFeed(listing.id));
  refresh();
  return result;
}
