import { createHmac } from "node:crypto";

/**
 * Spam checks for the appraisal form, kept free of Next.js and the database so they
 * can be unit-tested. The server action in ./actions.ts uses them.
 */

/** At most this many requests from one IP address in the window. */
export const RATE_LIMIT = { max: 5, windowMs: 60 * 60 * 1000 } as const;

/**
 * The sender's IP address from the request headers. On Vercel the first entry of
 * x-forwarded-for is the visitor. Null if there isn't one (e.g. local tests).
 */
export function clientIp(headers: Pick<Headers, "get">): string | null {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || headers.get("x-real-ip")?.trim();
  return ip ? ip.slice(0, 64) : null;
}

/**
 * A salted, one-way hash of the IP address (64 hex characters). The address itself is
 * never stored; the hash is used only for the rate limit and cleared after 7 days.
 */
export function hashSubmitter(ip: string, salt: string): string {
  return createHmac("sha256", salt).update(ip).digest("hex");
}

/** True when this sender already has the maximum number of requests in the window. */
export function isRateLimited(recentCount: number): boolean {
  return recentCount >= RATE_LIMIT.max;
}

/** The start of the rate-limit window, as an ISO timestamp. */
export function windowStart(now: Date): string {
  return new Date(now.getTime() - RATE_LIMIT.windowMs).toISOString();
}

/**
 * The honeypot: a hidden "website" field people never see or fill in. Bots that fill
 * every field get the normal thank-you, but nothing is saved.
 */
export function isHoneypotFilled(value: unknown): boolean {
  return typeof value === "string" && value.trim() !== "";
}

/** The path of the page the form was sent from, from the Referer header. */
export function sourcePath(referer: string | null): string | null {
  if (!referer) return null;
  try {
    return new URL(referer).pathname.slice(0, 200);
  } catch {
    return null;
  }
}

/** First name for the thank-you message. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}
