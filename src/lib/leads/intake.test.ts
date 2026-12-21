import { describe, expect, it } from "vitest";

import {
  RATE_LIMIT,
  clientIp,
  firstName,
  hashSubmitter,
  isHoneypotFilled,
  isRateLimited,
  sourcePath,
  windowStart,
} from "./intake";

describe("appraisal spam checks", () => {
  it("reads the visitor's IP from the first x-forwarded-for entry", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientIp(new Headers())).toBeNull();
  });

  it("hashes the IP with the salt: stable, 64 hex characters, never the IP itself", () => {
    const hash = hashSubmitter("203.0.113.7", "salt-one");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(hashSubmitter("203.0.113.7", "salt-one"));
    expect(hash).not.toContain("203");
    expect(hashSubmitter("203.0.113.7", "salt-two")).not.toBe(hash);
    expect(hashSubmitter("203.0.113.8", "salt-one")).not.toBe(hash);
  });

  it("allows 5 requests an hour, then stops the sixth", () => {
    expect(RATE_LIMIT.max).toBe(5);
    expect(isRateLimited(0)).toBe(false);
    expect(isRateLimited(4)).toBe(false);
    expect(isRateLimited(5)).toBe(true);
  });

  it("counts requests from the last hour", () => {
    expect(windowStart(new Date("2026-12-21T10:00:00Z"))).toBe("2026-12-21T09:00:00.000Z");
  });

  it("treats any text in the hidden field as a bot", () => {
    expect(isHoneypotFilled("https://spam.example")).toBe(true);
    expect(isHoneypotFilled("")).toBe(false);
    expect(isHoneypotFilled("   ")).toBe(false);
    expect(isHoneypotFilled(undefined)).toBe(false);
  });

  it("keeps only the path of the page the form was sent from", () => {
    expect(sourcePath("https://placekeeper.co.nz/appraisal?use=already-listed")).toBe("/appraisal");
    expect(sourcePath("not a url")).toBeNull();
    expect(sourcePath(null)).toBeNull();
  });

  it("thanks people by their first name", () => {
    expect(firstName("  Aroha  Smith ")).toBe("Aroha");
  });
});
