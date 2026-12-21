import "server-only";

import { createClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Supabase client with the SECRET key. It bypasses RLS, so:
 *  - use it only on the server, after the caller has been authorised (requireAdmin()),
 *    or in a public action that does its own checks (the appraisal form: src/lib/leads/actions.ts);
 *  - use it only for what the signed-in client can't do (sending invites, saving leads, scheduled jobs);
 *  - never pass its results to the browser without choosing the fields.
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("Missing SUPABASE_SECRET_KEY (server only). See .env.example.");
  }
  return createClient<Database>(publicEnv.supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
