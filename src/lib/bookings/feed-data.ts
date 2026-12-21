import "server-only";

import { maskFeedUrl } from "@/lib/channels/feed-url";
import { feedErrorMessage } from "@/lib/channels/types";
import { createClient } from "@/lib/supabase/server";
import { listingChannels, type ListingChannel } from "@/lib/validation/properties";

export type FeedStatus = {
  channel: ListingChannel;
  /** Masked (host and file name only): the full link is a secret and never sent to the browser. */
  savedLink: string | null;
  isMock: boolean;
  lastSyncedAt: string | null;
  ok: boolean | null;
  error: string | null;
};

/** Each channel's calendar feed for the property editor (RLS: admins only). */
export async function getCalendarFeeds(propertyId: string): Promise<FeedStatus[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("channel_listings")
    .select("channel, channel_feeds(provider, ical_url, last_synced_at, last_sync_ok, last_sync_error)")
    .eq("property_id", propertyId);

  return listingChannels.map((channel) => {
    const listing = data?.find((l) => l.channel === channel);
    const raw = listing?.channel_feeds;
    const feed = Array.isArray(raw) ? raw[0] : raw;
    const isMock = feed?.provider === "mock";
    return {
      channel,
      savedLink: feed?.ical_url ? maskFeedUrl(feed.ical_url) : isMock ? "Sample feed (local copies only)" : null,
      isMock,
      lastSyncedAt: feed?.last_synced_at ?? null,
      ok: feed?.last_sync_ok ?? null,
      error: feedErrorMessage(feed?.last_sync_error ?? null),
    };
  });
}

/** Feeds whose last import failed, for the bookings page banner and the dashboard. */
export async function getFailingFeeds() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("channel_feeds")
    .select("last_sync_error, channel_listings!inner(channel, property_id, properties!inner(name, archived_at))")
    .eq("last_sync_ok", false);
  return (data ?? [])
    .map((f) => {
      const l = f.channel_listings as unknown as {
        channel: string;
        property_id: string;
        properties: { name: string; archived_at: string | null };
      };
      return {
        propertyId: l.property_id,
        propertyName: l.properties.name,
        archived: l.properties.archived_at !== null,
        channel: l.channel,
        error: feedErrorMessage(f.last_sync_error),
      };
    })
    .filter((f) => !f.archived);
}
