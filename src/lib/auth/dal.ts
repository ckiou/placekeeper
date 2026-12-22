import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import { ADMIN_LOGIN, OWNER_LOGIN, homeFor, roleFromClaims, type Role } from "./route-access";

/**
 * Data Access Layer: the real authorisation check, run next to the data.
 * Every admin and owner page, Server Action and Route Handler calls one of these.
 * The proxy's redirects are only a fast first pass.
 */

export type SessionUser = {
  id: string;
  email: string;
  role: Role;
  organisationId: string;
  fullName: string | null;
};

/**
 * The signed-in user, from a verified session and their profile in the database, or
 * null. Cached for the length of one request, so many components can call it.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) return null;

  // The role comes from the database (RLS: a user can read only their own profile).
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, role, organisation_id, full_name, deactivated_at")
    .eq("id", userId)
    .maybeSingle();
  if (!profile) return null;

  // Their access was turned off: end the session (the refresh is refused, which signs
  // them out), so the proxy doesn't keep sending them back here.
  if (profile.deactivated_at) redirect("/auth/refresh");

  // The role changed since this session token was issued: get a fresh token first, so
  // the proxy and this check agree (otherwise their redirects could loop).
  if (roleFromClaims(data.claims) !== profile.role) {
    redirect("/auth/refresh");
  }

  return {
    id: profile.id,
    email: profile.email,
    role: profile.role,
    organisationId: profile.organisation_id,
    fullName: profile.full_name,
  };
});

/** For admin pages and actions. Redirects anyone who isn't an admin. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(ADMIN_LOGIN);
  if (user.role !== "admin") redirect(homeFor(user.role));
  return user;
}

export type OwnerUser = SessionUser & { role: "owner"; ownerId: string; ownerName: string };

/** For owner portal pages and actions. Redirects anyone who isn't a linked owner. */
export const requireOwner = cache(async (): Promise<OwnerUser> => {
  const user = await getCurrentUser();
  if (!user) redirect(OWNER_LOGIN);
  if (user.role !== "owner") redirect(homeFor(user.role));

  const supabase = await createClient();
  const { data: owner } = await supabase
    .from("owners")
    .select("id, display_name")
    .eq("profile_id", user.id)
    .maybeSingle();
  // A login with the owner role but no owners row has nothing to see.
  if (!owner) redirect(`${OWNER_LOGIN}?error=no-access`);

  return { ...user, role: "owner", ownerId: owner.id, ownerName: owner.display_name };
});
