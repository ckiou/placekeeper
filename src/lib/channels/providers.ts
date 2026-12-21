import "server-only";

import { fetchIcalText } from "./ical/fetch";
import { parseIcal } from "./ical/parse";
import { mockProvider } from "./mock";
import { FeedError, type ChannelProvider, type ProviderName } from "./types";

export const icalProvider: ChannelProvider = {
  name: "ical",
  async fetchEvents(feed) {
    if (!feed.icalUrl) throw new FeedError("no_url");
    return parseIcal(await fetchIcalText(feed.channel, feed.icalUrl));
  },
};

/** A channel-manager provider joins here later, behind the same interface. */
const providers: Record<ProviderName, ChannelProvider> = { ical: icalProvider, mock: mockProvider };

export function providerFor(name: ProviderName): ChannelProvider {
  return providers[name];
}
