import { describe, expect, it } from "vitest";

import { magicLinkSchema, newPasswordSchema, passwordLoginSchema } from "./auth";

describe("login schemas", () => {
  it("trims and lower-cases emails", () => {
    expect(magicLinkSchema.parse({ email: "  Owner1@Example.TEST " })).toEqual({ email: "owner1@example.test" });
  });

  it("rejects invalid emails", () => {
    expect(magicLinkSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
  });

  it("needs a password to log in", () => {
    expect(passwordLoginSchema.safeParse({ email: "a@example.test", password: "" }).success).toBe(false);
  });
});

describe("new admin passwords", () => {
  it("need 12+ characters with letters and a number", () => {
    expect(newPasswordSchema.safeParse("short1").success).toBe(false);
    expect(newPasswordSchema.safeParse("longbutnonumbers").success).toBe(false);
    expect(newPasswordSchema.safeParse("a-good-passw0rd").success).toBe(true);
  });
});
