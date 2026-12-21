import "server-only";

import { todayInNZ } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { listingChannels, type ListingChannel } from "@/lib/validation/properties";

import { providerFor } from "./providers";
import { countChanges, reconcile, shouldDistrustEmptyFeed, type Changes } from "./reconcile";
import { FeedError, type FeedErrorCode, type FeedForSync, type ProviderName } from "./types";

/**
 * Imports bookings from channel feeds. Runs with the secret key, so callers must be either
 * the scheduled job (checked by its shared secret) or an admin (requireAdmin()).
 * Logs only error codes and counts: never feed addresses or guest names.
 */

export type SyncResult =
  | { ok: true; added: number; updated: number; cancelled: number; blocks: number }
  | { ok: false; error: FeedErrorCode };

type Admin = ReturnType<typeof createAdminClient>;

const FEED_SELECT =
  "channel_listing_id, organisation_id, provider, ical_url, last_sync_error, consecutive_failures, " +
  "channel_listings!inner(channel, property_id, properties!inner(archived_at))";

type FeedRow = {
  channel_listing_id: string;
  organisation_id: string;
  provider: ProviderName;
  ical_url: string | null;
  last_sync_error: string | null;
  consecutive_failures: number;
  channel_listings: { channel: string; property_id: string; properties: { archived_at: string | null } };
};

function toFeed(row: FeedRow): FeedForSync | null {
  const channel = row.channel_listings.channel;
  if (!listingChannels.includes(channel as ListingChannel)) return null;
  return {
    channelListingId: row.channel_listing_id,
    propertyId: row.channel_listings.property_id,
    organisationId: row.organisation_id,
    channel: channel as ListingChannel,
    provider: row.provider,
    icalUrl: row.ical_url,
  };
}

async function recordResult(admin: Admin, row: FeedRow, error: FeedErrorCode | null) {
  await admin
    .from("channel_feeds")
    .update({
      last_synced_at: new Date().toISOString(),
      last_sync_ok: error === null,
      last_sync_error: error,
      consecutive_failures: error === null ? 0 : row.consecutive_failures + 1,
    })
    .eq("channel_listing_id", row.channel_listing_id);
}

async function applyChanges(admin: Admin, feed: FeedForSync, changes: Changes): Promise<boolean> {
  const results = [];
  if (changes.addBookings.length > 0) {
    results.push(
      await admin.from("bookings").insert(
        changes.addBookings.map((e) => ({
          organisation_id: feed.organisationId,
          property_id: feed.propertyId,
          channel_listing_id: feed.channelListingId,
          source: feed.channel,
          external_uid: e.uid,
          status: "confirmed" as const,
          guest_first_name: e.guestFirstName,
          guests: e.guests,
          check_in: e.checkIn,
          check_out: e.checkOut,
        })),
      ),
    );
  }
  for (const u of changes.updateBookings) {
    results.push(
      await admin
        .from("bookings")
        .update({
          check_in: u.checkIn,
          check_out: u.checkOut,
          status: u.status,
          ...(u.guestFirstName !== undefined ? { guest_first_name: u.guestFirstName } : {}),
          ...(u.guests !== undefined ? { guests: u.guests } : {}),
        })
        .eq("id", u.id),
    );
  }
  if (changes.cancelBookings.length > 0) {
    results.push(await admin.from("bookings").update({ status: "cancelled" }).in("id", changes.cancelBookings));
  }
  if (changes.addBlocks.length > 0) {
    results.push(
      await admin.from("blocks").insert(
        changes.addBlocks.map((e) => ({
          organisation_id: feed.organisationId,
          property_id: feed.propertyId,
          starts_on: e.checkIn,
          ends_on: e.checkOut,
          reason: "channel_unavailable" as const,
          source: feed.channel,
          external_uid: e.uid,
        })),
      ),
    );
  }
  for (const u of changes.updateBlocks) {
    results.push(await admin.from("blocks").update({ starts_on: u.startsOn, ends_on: u.endsOn }).eq("id", u.id));
  }
  if (changes.deleteBlocks.length > 0) {
    results.push(await admin.from("blocks").delete().in("id", changes.deleteBlocks));
  }
  const failed = results.find((r) => r.error);
  if (failed?.error) console.error("calendar import save failed", failed.error.code);
  return !failed;
}

async function syncRow(admin: Admin, row: FeedRow, today: string): Promise<SyncResult> {
  const feed = toFeed(row);
  if (!feed) return { ok: false, error: "bad_url" };

  let events;
  try {
    events = await providerFor(feed.provider).fetchEvents(feed, today);
  } catch (error) {
    const code: FeedErrorCode = error instanceof FeedError ? error.code : "network";
    console.error("calendar import failed", code);
    await recordResult(admin, row, code);
    return { ok: false, error: code };
  }

  const [bookingsRes, blocksRes] = await Promise.all([
    admin
      .from("bookings")
      .select("id, external_uid, check_in, check_out, status, guest_first_name, guests")
      .eq("channel_listing_id", feed.channelListingId)
      .not("external_uid", "is", null),
    admin
      .from("blocks")
      .select("id, external_uid, starts_on, ends_on")
      .eq("property_id", feed.propertyId)
      .eq("source", feed.channel)
      .not("external_uid", "is", null),
  ]);
  if (bookingsRes.error || blocksRes.error) {
    await recordResult(admin, row, "save_failed");
    return { ok: false, error: "save_failed" };
  }

  const bookings = bookingsRes.data.map((b) => ({
    id: b.id,
    externalUid: b.external_uid as string,
    checkIn: b.check_in,
    checkOut: b.check_out,
    status: b.status,
    guestFirstName: b.guest_first_name,
    guests: b.guests,
  }));
  const blocks = blocksRes.data.map((b) => ({
    id: b.id,
    externalUid: b.external_uid as string,
    startsOn: b.starts_on,
    endsOn: b.ends_on,
  }));

  if (shouldDistrustEmptyFeed({ events, bookings, today, lastError: row.last_sync_error })) {
    await recordResult(admin, row, "empty_feed");
    return { ok: false, error: "empty_feed" };
  }

  const changes = reconcile({ events, bookings, blocks, today });
  if (!(await applyChanges(admin, feed, changes))) {
    await recordResult(admin, row, "save_failed");
    return { ok: false, error: "save_failed" };
  }
  await recordResult(admin, row, null);
  return { ok: true, ...countChanges(changes) };
}

/** Syncs one listing's feed (the admin's "Sync now"). */
export async function syncFeed(channelListingId: string): Promise<SyncResult> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("channel_feeds")
    .select(FEED_SELECT)
    .eq("channel_listing_id", channelListingId)
    .maybeSingle();
  if (error || !data) return { ok: false, error: "no_url" };
  return syncRow(admin, data as unknown as FeedRow, todayInNZ());
}

/** Syncs every feed of every active property, four at a time (the hourly job). */
export async function syncAllFeeds() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("channel_feeds")
    .select(FEED_SELECT)
    .is("channel_listings.properties.archived_at", null);
  if (error) {
    console.error("calendar import: couldn't list feeds", error.code);
    return { feeds: 0, ok: 0, failed: 0, added: 0, updated: 0, cancelled: 0 };
  }
  const rows = (data as unknown as FeedRow[]).filter(
    (r) => r.channel_listings.properties.archived_at === null && (r.provider === "mock" || r.ical_url),
  );
  const today = todayInNZ();
  const results: SyncResult[] = [];
  for (let i = 0; i < rows.length; i += 4) {
    results.push(...(await Promise.all(rows.slice(i, i + 4).map((r) => syncRow(admin, r, today)))));
  }
  const summary = { feeds: rows.length, ok: 0, failed: 0, added: 0, updated: 0, cancelled: 0 };
  for (const r of results) {
    if (r.ok) {
      summary.ok++;
      summary.added += r.added;
      summary.updated += r.updated;
      summary.cancelled += r.cancelled;
    } else summary.failed++;
  }
  return summary;
}
