import { describe, expect, it } from "vitest";

import { ownerDetailsSchema, ownerPayoutSchema, ownerSelfPayoutSchema, portalStatus } from "./owners";

describe("owner details", () => {
  it("tidies the email and blanks", () => {
    expect(
      ownerDetailsSchema.parse({ displayName: " Hana ", legalName: "", email: " Hana@Example.TEST ", phone: "", gstRegistered: false }),
    ).toEqual({ displayName: "Hana", legalName: null, email: "hana@example.test", phone: null, gstRegistered: false });
  });

  it("needs a name and a valid email", () => {
    expect(ownerDetailsSchema.safeParse({ displayName: "", legalName: "", email: "x@y.nz", phone: "", gstRegistered: false }).success).toBe(false);
    expect(ownerDetailsSchema.safeParse({ displayName: "A", legalName: "", email: "nope", phone: "", gstRegistered: false }).success).toBe(false);
  });
});

describe("payout details", () => {
  it("normalises valid numbers and allows blanks", () => {
    expect(ownerPayoutSchema.parse({ bankAccount: "12 3456 7890123 01", irdNumber: "49091850", gstNumber: "" })).toEqual({
      bankAccount: "12-3456-7890123-001",
      irdNumber: "049-091-850",
      gstNumber: null,
    });
  });

  it("refuses invalid numbers", () => {
    expect(ownerPayoutSchema.safeParse({ bankAccount: "123", irdNumber: "", gstNumber: "" }).success).toBe(false);
    expect(ownerPayoutSchema.safeParse({ bankAccount: "", irdNumber: "136410133", gstNumber: "" }).success).toBe(false);
    expect(ownerPayoutSchema.safeParse({ bankAccount: "", irdNumber: "", gstNumber: "12345" }).success).toBe(false);
  });

  it("explains what's wrong in plain words", () => {
    const result = ownerSelfPayoutSchema.safeParse({ bankAccount: "", irdNumber: "49091851" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("That isn't a valid IRD number. Check the 8 or 9 digits.");
  });

  it("asks owners for at least one value", () => {
    expect(ownerSelfPayoutSchema.safeParse({ bankAccount: "", irdNumber: "" }).success).toBe(false);
    expect(ownerSelfPayoutSchema.safeParse({ bankAccount: "", irdNumber: "49091850" }).success).toBe(true);
  });
});

describe("portal status", () => {
  it("is not invited, invited or active", () => {
    const base = { hasLogin: false, invitedAt: null, confirmedAt: null, lastSignInAt: null };
    expect(portalStatus(base)).toEqual({ kind: "not-invited" });
    expect(portalStatus({ ...base, hasLogin: true, invitedAt: "2026-12-22T00:00:00Z" })).toEqual({
      kind: "invited",
      invitedAt: "2026-12-22T00:00:00Z",
    });
    expect(portalStatus({ ...base, hasLogin: true, confirmedAt: "2026-12-22T00:00:00Z" })).toEqual({ kind: "active" });
  });
});
