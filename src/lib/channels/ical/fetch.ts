import "server-only";

import type { ListingChannel } from "@/lib/validation/properties";

import { isFeedHost, isFeedUrl } from "../feed-url";
import { FeedError } from "../types";

const TIMEOUT_MS = 15_000;
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;

/**
 * Downloads an iCal feed safely: https only, only from the channel's own domains (checked
 * again on every redirect), with a timeout and a size limit. Failures become FeedError
 * codes; the address (a secret link) is never logged or put in an error.
 */
export async function fetchIcalText(channel: ListingChannel, feedUrl: string): Promise<string> {
  if (!isFeedUrl(channel, feedUrl)) throw new FeedError("bad_url");

  let url = feedUrl;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: "manual",
        signal,
        cache: "no-store",
        headers: { Accept: "text/calendar, text/plain;q=0.9, */*;q=0.1", "User-Agent": "PlaceKeeper-calendar-import" },
      });
    } catch (error) {
      throw new FeedError(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network");
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) throw new FeedError("http_error");
      const next = new URL(location, url);
      if (next.protocol !== "https:" || !isFeedHost(channel, next.hostname)) throw new FeedError("bad_url");
      url = next.toString();
      continue;
    }
    if (!res.ok || !res.body) throw new FeedError("http_error");

    const declared = Number(res.headers.get("content-length") ?? "0");
    if (declared > MAX_BYTES) throw new FeedError("too_large");
    return readLimited(res.body);
  }
  throw new FeedError("http_error");
}

async function readLimited(body: ReadableStream<Uint8Array>): Promise<string> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new FeedError("too_large");
    }
    chunks.push(value);
  }
  return new TextDecoder("utf-8").decode(Buffer.concat(chunks));
}
