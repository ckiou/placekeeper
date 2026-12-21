import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";

import { decryptOptional, decryptSecret, encryptOptional, encryptSecret, SecretKeyError, secretContext } from "./secret";

const key = randomBytes(32).toString("base64");
const otherKey = randomBytes(32).toString("base64");
const ctx = secretContext.bankAccount("00000000-0000-4000-8000-0000000000c1");

describe("encryptSecret / decryptSecret", () => {
  it("round-trips a value", () => {
    const stored = encryptSecret("12-3456-7890123-001", ctx, key);
    expect(stored).toMatch(/^v1:[\w-]+:[\w-]+:[\w-]+$/);
    expect(stored).not.toContain("7890123");
    expect(decryptSecret(stored, ctx, key)).toBe("12-3456-7890123-001");
  });

  it("uses a fresh IV each time", () => {
    expect(encryptSecret("same", ctx, key)).not.toBe(encryptSecret("same", ctx, key));
  });

  it("detects a changed ciphertext", () => {
    const stored = encryptSecret("1234", ctx, key);
    const parts = stored.split(":");
    const ct = Buffer.from(parts[3], "base64url");
    ct[0] ^= 1;
    parts[3] = ct.toString("base64url");
    expect(() => decryptSecret(parts.join(":"), ctx, key)).toThrow();
  });

  it("won't decrypt a value moved to another row or column", () => {
    const stored = encryptSecret("1234", ctx, key);
    expect(() => decryptSecret(stored, secretContext.irdNumber("00000000-0000-4000-8000-0000000000c1"), key)).toThrow();
    expect(() => decryptSecret(stored, secretContext.bankAccount("00000000-0000-4000-8000-0000000000c2"), key)).toThrow();
  });

  it("won't decrypt with another key", () => {
    const stored = encryptSecret("1234", ctx, key);
    expect(() => decryptSecret(stored, ctx, otherKey)).toThrow();
  });

  it("refuses a missing or wrong-length key", () => {
    expect(() => encryptSecret("x", ctx, "")).toThrow(SecretKeyError);
    expect(() => encryptSecret("x", ctx, Buffer.alloc(16).toString("base64"))).toThrow(SecretKeyError);
  });

  it("refuses unknown formats", () => {
    expect(() => decryptSecret("plain text", ctx, key)).toThrow();
    expect(() => decryptSecret("v2:a:b:c", ctx, key)).toThrow();
  });
});

describe("optional helpers (key from the environment)", () => {
  it("encrypts and decrypts with DATA_ENCRYPTION_KEY, null for empty", () => {
    process.env.DATA_ENCRYPTION_KEY = key;
    const stored = encryptOptional("door 4321", ctx);
    expect(stored).not.toBeNull();
    expect(decryptOptional(stored, ctx)).toBe("door 4321");
    expect(encryptOptional("", ctx)).toBeNull();
    expect(decryptOptional(null, ctx)).toBeNull();
  });

  it("returns null (without the value in the log) when a value can't be read", () => {
    process.env.DATA_ENCRYPTION_KEY = key;
    const stored = encryptSecret("secret-value", ctx, otherKey);
    const logged: unknown[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => logged.push(...args);
    try {
      expect(decryptOptional(stored, ctx)).toBeNull();
    } finally {
      console.error = original;
    }
    expect(JSON.stringify(logged)).not.toContain("secret-value");
    expect(JSON.stringify(logged)).not.toContain(stored);
  });
});
