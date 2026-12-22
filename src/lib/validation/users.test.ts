import { describe, expect, it } from "vitest";

import { newUserSchema, ownPasswordSchema, userDetailsSchema, userStatus } from "./users";

describe("team user details", () => {
  it("tidies the email and a blank phone", () => {
    expect(newUserSchema.parse({ fullName: " Aroha Ngata ", email: " Aroha@Example.TEST ", phone: "" })).toEqual({
      fullName: "Aroha Ngata",
      email: "aroha@example.test",
      phone: null,
    });
  });

  it("needs a name and a valid email", () => {
    expect(newUserSchema.safeParse({ fullName: " ", email: "a@example.test", phone: "" }).success).toBe(false);
    expect(newUserSchema.safeParse({ fullName: "Aroha", email: "nope", phone: "" }).success).toBe(false);
  });

  it("never passes on an email, role or access change with the details", () => {
    expect(
      userDetailsSchema.parse({ fullName: "Aroha", phone: "", email: "x@example.test", role: "owner", deactivated_at: null }),
    ).toEqual({ fullName: "Aroha", phone: null });
  });
});

describe("own password", () => {
  it("needs a strong password typed the same twice", () => {
    expect(ownPasswordSchema.safeParse({ password: "long-enough-1", confirm: "long-enough-1" }).success).toBe(true);
    expect(ownPasswordSchema.safeParse({ password: "long-enough-1", confirm: "long-enough-2" }).success).toBe(false);
    expect(ownPasswordSchema.safeParse({ password: "short1", confirm: "short1" }).success).toBe(false);
    expect(ownPasswordSchema.safeParse({ password: "no-numbers-here", confirm: "no-numbers-here" }).success).toBe(false);
  });
});

describe("user status", () => {
  const base = { deactivatedAt: null, invitedAt: null, confirmedAt: null, lastSignInAt: null };
  const time = "2026-12-22T00:00:00Z";

  it("is not invited, invited or active", () => {
    expect(userStatus(base)).toEqual({ kind: "not-invited" });
    expect(userStatus({ ...base, invitedAt: time })).toEqual({ kind: "invited", invitedAt: time });
    expect(userStatus({ ...base, invitedAt: time, confirmedAt: time })).toEqual({ kind: "active" });
  });

  it("is off whenever access was turned off", () => {
    expect(userStatus({ deactivatedAt: time, invitedAt: time, confirmedAt: time, lastSignInAt: time })).toEqual({ kind: "off", since: time });
  });
});
