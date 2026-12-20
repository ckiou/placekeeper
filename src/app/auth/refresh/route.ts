import { NextResponse, type NextRequest } from "next/server";

import { homeFor, roleFromClaims } from "@/lib/auth/route-access";
import { createClient } from "@/lib/supabase/server";

/**
 * Gets a fresh session token (so it carries the user's current role), then sends them
 * to their home page. Used when an admin has changed someone's role.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.refreshSession();
  if (error || !data.session) {
    await supabase.auth.signOut({ scope: "local" });
    return NextResponse.redirect(new URL("/login", request.url));
  }
  const { data: claimsData } = await supabase.auth.getClaims();
  return NextResponse.redirect(new URL(homeFor(roleFromClaims(claimsData?.claims)), request.url));
}
