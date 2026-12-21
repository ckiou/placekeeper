/**
 * The channel adapter. Every source of bookings (iCal today, a channel manager later)
 * implements ChannelProvider and returns plain ChannelEvents; reconcile.ts turns them into
 * rows in the one bookings table (and blocks), whatever the provider.
 */
import type { ListingChannel } from "@/lib/validation/properties";

export type ChannelEvent = {
  /** The provider's stable id for this stay or blocked period (the iCal UID). */
  uid: string;
  kind: "stay" | "unavailable";
  /** YYYY-MM-DD, Pacific/Auckland. */
  checkIn: string;
  /** YYYY-MM-DD, the departure day (exclusive). */
  checkOut: string;
  /** First name only, when the channel shares it. Never any other guest detail. */
  guestFirstName: string | null;
  guests: number | null;
};

export type ProviderName = "ical" | "mock";

export type FeedForSync = {
  channelListingId: string;
  propertyId: string;
  organisationId: string;
  channel: ListingChannel;
  provider: ProviderName;
  icalUrl: string | null;
};

export interface ChannelProvider {
  readonly name: ProviderName;
  fetchEvents(feed: FeedForSync, today: string): Promise<ChannelEvent[]>;
}

/** Short codes stored in channel_feeds.last_sync_error. Never the feed address. */
export type FeedErrorCode =
  | "no_url"
  | "bad_url"
  | "timeout"
  | "network"
  | "http_error"
  | "too_large"
  | "not_ical"
  | "empty_feed"
  | "mock_disabled"
  | "save_failed";

export class FeedError extends Error {
  constructor(public readonly code: FeedErrorCode) {
    super(code);
    this.name = "FeedError";
  }
}

/** Plain-English explanations for the admin. */
export const feedErrorMessages: Record<FeedErrorCode, string> = {
  no_url: "No calendar link saved yet.",
  bad_url: "The calendar link isn't an https address on the booking site's own domain.",
  timeout: "The booking site took too long to answer. It will try again next hour.",
  network: "Couldn't reach the booking site. It will try again next hour.",
  http_error: "The booking site refused the link. Check it's the current calendar export link.",
  too_large: "The calendar file was unexpectedly large, so it wasn't read.",
  not_ical: "The link didn't return a calendar file. Check it's the export (iCal) link, not the listing page.",
  empty_feed:
    "The calendar came back empty although stays were expected, so nothing was changed. If it's still empty next hour, it will be accepted.",
  mock_disabled: "This is a sample feed and only works on a local copy.",
  save_failed: "The calendar was read but saving failed. It will try again next hour.",
};

export function feedErrorMessage(code: string | null): string | null {
  if (!code) return null;
  return code in feedErrorMessages ? feedErrorMessages[code as FeedErrorCode] : "The last import failed.";
}
