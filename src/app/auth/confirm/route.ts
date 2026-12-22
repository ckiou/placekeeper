import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { homeFor, roleFromClaims, safeNextPath } from "@/lib/auth/route-access";
import { createClient } from "@/lib/supabase/server";

const allowedTypes: EmailOtpType[] = ["email", "magiclink", "invite"];

/**
 * The link in login and invite emails lands here. We verify the one-time token on our
 * own server, which sets the session cookie, then send the person to their portal.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const failed = NextResponse.redirect(new URL("/login?error=link", request.url));

  if (!tokenHash || !type || !allowedTypes.includes(type)) return failed;

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) return failed;

  const { data } = await supabase.auth.getClaims();
  const role = roleFromClaims(data?.claims);
  // A new team user has no password yet: they choose one first.
  if (type === "invite" && role === "admin") {
    return NextResponse.redirect(new URL("/admin/password?welcome=1", request.url));
  }
  const home = homeFor(role);
  const next = safeNextPath(searchParams.get("next"), home);
  // Only follow `next` inside the person's own area.
  return NextResponse.redirect(new URL(next.startsWith(home) ? next : home, request.url));
}
