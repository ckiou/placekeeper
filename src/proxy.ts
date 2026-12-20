import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { decideRoute, roleFromClaims } from "@/lib/auth/route-access";

/**
 * Runs before admin, owner and login pages:
 *  1. refreshes the Supabase session cookie when it's about to expire;
 *  2. makes OPTIMISTIC redirects (signed-out visitors to a login page, owners away from
 *     /admin). The real checks are requireAdmin() / requireOwner() and RLS.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
        },
      },
    },
  );

  // Verifies the session (and refreshes it if needed). Must run before anything else.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  const decision = decideRoute(
    request.nextUrl.pathname,
    { signedIn: Boolean(claims?.sub), role: roleFromClaims(claims) },
    request.nextUrl.search,
  );

  if (decision.action === "redirect") {
    const redirect = NextResponse.redirect(new URL(decision.to, request.url));
    // Keep any refreshed session cookies.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  // Only the pages that need a session. The public website never runs the proxy.
  matcher: ["/admin/:path*", "/portal/:path*", "/login", "/auth/:path*"],
};
