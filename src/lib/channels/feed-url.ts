/**
 * Which addresses an iCal feed may be downloaded from. Admins paste these links, and the
 * server fetches them on a schedule, so only https addresses on each booking site's own
 * domains are allowed (no internal or arbitrary hosts).
 */
import type { ListingChannel } from "@/lib/validation/properties";

export const feedHosts: Record<ListingChannel, string[]> = {
  // Airbnb serves calendar exports from its country sites too, e.g. airbnb.com.au.
  airbnb: ["airbnb.co.nz", "airbnb.com", "airbnb.com.au", "airbnb.co.uk", "airbnb.ca"],
  // Bookabach is part of Vrbo; its calendar exports may come from either.
  bookabach: ["bookabach.co.nz", "vrbo.com", "homeaway.com"],
  trademe: ["trademe.co.nz"],
};

export const feedHelp: Record<ListingChannel, string> = {
  airbnb:
    "In Airbnb: Listings → your listing → Availability → Connect calendars → Export calendar. Copy the link ending in .ics.",
  bookabach:
    "In Bookabach: your listing's Calendar → Import/Export (or Sync calendars) → Export. Copy the calendar link.",
  trademe: "Trade Me holiday homes: copy the listing's calendar export (iCal) link, if it offers one.",
};

export function isFeedHost(channel: ListingChannel, hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return feedHosts[channel].some((h) => host === h || host.endsWith(`.${h}`));
}

/** True when the address is https, has no login details or odd port, and is on the channel's domains. */
export function isFeedUrl(channel: ListingChannel, value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return false;
  return isFeedHost(channel, url.hostname);
}

/** For showing a saved feed link without revealing its secret part: "airbnb.co.nz/…/1234.ics". */
export function maskFeedUrl(value: string): string {
  try {
    const url = new URL(value);
    const last = url.pathname.split("/").filter(Boolean).pop() ?? "";
    return `${url.hostname.replace(/^www\./, "")}/…/${last.slice(-12)}`;
  } catch {
    return "Saved";
  }
}
