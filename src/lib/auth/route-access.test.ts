import { describe, expect, it } from "vitest";

import { decideRoute, roleFromClaims, safeNextPath, type Visitor } from "./route-access";

const signedOut: Visitor = { signedIn: false, role: null };
const owner: Visitor = { signedIn: true, role: "owner" };
const admin: Visitor = { signedIn: true, role: "admin" };
const noRole: Visitor = { signedIn: true, role: null };

describe("decideRoute", () => {
  it("lets everyone see the public website", () => {
    for (const v of [signedOut, owner, admin, noRole]) {
      expect(decideRoute("/", v)).toEqual({ action: "allow" });
      expect(decideRoute("/properties", v)).toEqual({ action: "allow" });
    }
  });

  it("sends signed-out visitors to the right login, remembering where they were going", () => {
    expect(decideRoute("/admin/owners", signedOut)).toEqual({ action: "redirect", to: "/admin/login?next=%2Fadmin%2Fowners" });
    expect(decideRoute("/portal", signedOut, "?x=1")).toEqual({ action: "redirect", to: "/login?next=%2Fportal%3Fx%3D1" });
  });

  it("keeps owners out of the admin portal", () => {
    expect(decideRoute("/admin", owner)).toEqual({ action: "redirect", to: "/portal" });
    expect(decideRoute("/admin/leads", owner)).toEqual({ action: "redirect", to: "/portal" });
  });

  it("sends admins to the admin portal", () => {
    expect(decideRoute("/portal", admin)).toEqual({ action: "redirect", to: "/admin" });
    expect(decideRoute("/admin/login", admin)).toEqual({ action: "redirect", to: "/admin" });
    expect(decideRoute("/login", admin)).toEqual({ action: "redirect", to: "/admin" });
  });

  it("lets each role into its own area", () => {
    expect(decideRoute("/admin/bookings", admin)).toEqual({ action: "allow" });
    expect(decideRoute("/portal/statements", owner)).toEqual({ action: "allow" });
    expect(decideRoute("/login", owner)).toEqual({ action: "redirect", to: "/portal" });
  });

  it("treats a login with no role as signed out for the portals, without looping on /login", () => {
    expect(decideRoute("/admin", noRole)).toEqual({ action: "redirect", to: "/admin/login?next=%2Fadmin" });
    expect(decideRoute("/portal", noRole)).toEqual({ action: "redirect", to: "/login?next=%2Fportal" });
    expect(decideRoute("/login", noRole)).toEqual({ action: "allow" });
  });

  it("does not treat look-alike paths as the portals", () => {
    expect(decideRoute("/administrator", signedOut)).toEqual({ action: "allow" });
    expect(decideRoute("/portals", signedOut)).toEqual({ action: "allow" });
  });
});

describe("safeNextPath", () => {
  it("accepts paths on this site", () => {
    expect(safeNextPath("/admin/leads", "/admin")).toBe("/admin/leads");
  });

  it("rejects other websites and odd values", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "admin", "", null, undefined]) {
      expect(safeNextPath(bad, "/admin")).toBe("/admin");
    }
  });
});

describe("roleFromClaims", () => {
  it("reads the server-set role from app_metadata", () => {
    expect(roleFromClaims({ app_metadata: { role: "admin" } })).toBe("admin");
    expect(roleFromClaims({ app_metadata: { role: "owner" } })).toBe("owner");
  });

  it("ignores anything else, including the user-editable user_metadata", () => {
    expect(roleFromClaims({ user_metadata: { role: "admin" } })).toBeNull();
    expect(roleFromClaims({ app_metadata: { role: "superuser" } })).toBeNull();
    expect(roleFromClaims(null)).toBeNull();
    expect(roleFromClaims("admin")).toBeNull();
  });
});
