import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { cookies } from "next/headers";

import { publicEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers, acting as
 * the signed-in user (RLS applies). Create a new one per request.
 *
 * With Cache Components, anything that calls this reads cookies, so it must render
 * inside a <Suspense> boundary.
 */
export async function createClient() {
  // Signed-in reads always happen per request. Supabase checks the session token's
  // expiry against the clock, which Next.js only allows after `connection()`.
  await connection();
  const cookieStore = await cookies();

  return createServerClient<Database>(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only. Safe to ignore:
          // the proxy refreshes the session cookie on every request.
        }
      },
    },
  });
}

/**
 * Supabase client with no session, acting as the public (`anon`). For the public
 * website: it reads no cookies, so its results can be cached and prerendered.
 */
export function createPublicClient() {
  return createSupabaseClient<Database>(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
