/**
 * A mock provider: predictable stays for a listing, without any network. It stands in for
 * a real channel on local copies, in tests and in the seed data, and shows the adapter
 * works with more than one provider. Production refuses it unless CHANNEL_MOCK_ENABLED=1.
 */
import { addDays } from "./ical/parse";
import { FeedError, type ChannelEvent, type ChannelProvider } from "./types";

const NAMES = ["Aroha", "Ben", "Chloe", "Daniel", "Ella", "Finn", "Grace", "Hemi", "Isla", "Jack"];

/** A small stable number from a string (so each listing gets its own pattern). */
function seedOf(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/**
 * Three stays and one blocked period in the 60 days from a fixed anchor date, so repeated
 * syncs return the same events (and re-runs update rather than duplicate).
 */
export function mockEvents(channelListingId: string, today: string): ChannelEvent[] {
  const seed = seedOf(channelListingId);
  // Anchor to the start of the current month so the events don't shift every day.
  const anchor = `${today.slice(0, 7)}-01`;
  const start = 3 + (seed % 9);
  const events: ChannelEvent[] = [];
  let day = start;
  for (let n = 0; n < 3; n++) {
    const nights = 2 + ((seed >>> (n * 3)) % 4);
    events.push({
      uid: `mock-${channelListingId}-${anchor}-${n}@placekeeper.test`,
      kind: "stay",
      checkIn: addDays(anchor, day),
      checkOut: addDays(anchor, day + nights),
      guestFirstName: NAMES[(seed + n) % NAMES.length],
      guests: 2 + ((seed >>> n) % 4),
    });
    day += nights + 6 + ((seed >>> (n + 2)) % 7);
  }
  events.push({
    uid: `mock-${channelListingId}-${anchor}-blocked@placekeeper.test`,
    kind: "unavailable",
    checkIn: addDays(anchor, day + 3),
    checkOut: addDays(anchor, day + 5),
    guestFirstName: null,
    guests: null,
  });
  return events;
}

export function mockEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.CHANNEL_MOCK_ENABLED === "1";
}

export const mockProvider: ChannelProvider = {
  name: "mock",
  async fetchEvents(feed, today) {
    if (!mockEnabled()) throw new FeedError("mock_disabled");
    return mockEvents(feed.channelListingId, today);
  },
};
