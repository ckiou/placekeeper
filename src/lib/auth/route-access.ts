/**
 * Where each kind of visitor may go. A pure function so it can be unit-tested, used by
 * src/proxy.ts for fast, OPTIMISTIC redirects based on the session cookie.
 *
 * This is not the security boundary: every admin and owner page and action checks
 * again with requireAdmin() / requireOwner() (src/lib/auth/dal.ts), and RLS checks
 * again in the database.
 */

export type Role = "admin" | "owner";

export type Visitor = {
  signedIn: boolean;
  /** Role from the session's app_metadata (set by the server only), if any. */
  role: Role | null;
};

export type RouteDecision = { action: "allow" } | { action: "redirect"; to: string };

const allow: RouteDecision = { action: "allow" };
const redirectTo = (to: string): RouteDecision => ({ action: "redirect", to });

export const ADMIN_HOME = "/admin";
export const OWNER_HOME = "/portal";
export const ADMIN_LOGIN = "/admin/login";
export const OWNER_LOGIN = "/login";

function within(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/** The home page for a signed-in role. */
export function homeFor(role: Role | null): string {
  return role === "admin" ? ADMIN_HOME : role === "owner" ? OWNER_HOME : OWNER_LOGIN;
}

/**
 * Only allow `next` values that are paths on this site, so a login link can't send
 * someone to another website.
 */
export function safeNextPath(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return fallback;
  }
  return next;
}

function withNext(login: string, pathname: string, search = "") {
  return `${login}?next=${encodeURIComponent(pathname + search)}`;
}

export function decideRoute(pathname: string, visitor: Visitor, search = ""): RouteDecision {
  const { signedIn, role } = visitor;

  if (pathname === ADMIN_LOGIN) {
    return role === "admin" ? redirectTo(ADMIN_HOME) : allow;
  }

  if (within(pathname, ADMIN_HOME)) {
    if (role === "admin") return allow;
    if (role === "owner") return redirectTo(OWNER_HOME);
    return redirectTo(withNext(ADMIN_LOGIN, pathname, search));
  }

  if (within(pathname, OWNER_HOME)) {
    if (role === "owner") return allow;
    if (role === "admin") return redirectTo(ADMIN_HOME);
    return redirectTo(withNext(OWNER_LOGIN, pathname, search));
  }

  if (pathname === OWNER_LOGIN && signedIn && role) {
    return redirectTo(homeFor(role));
  }

  return allow;
}

/** Reads the role from verified session claims. Anything unexpected means no role. */
export function roleFromClaims(claims: unknown): Role | null {
  if (!claims || typeof claims !== "object") return null;
  const appMetadata = (claims as { app_metadata?: unknown }).app_metadata;
  if (!appMetadata || typeof appMetadata !== "object") return null;
  const role = (appMetadata as { role?: unknown }).role;
  return role === "admin" || role === "owner" ? role : null;
}
