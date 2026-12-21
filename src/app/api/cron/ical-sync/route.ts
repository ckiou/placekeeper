import { timingSafeEqual } from "node:crypto";

import { syncAllFeeds } from "@/lib/channels/sync";

// The hourly job (pg_cron + pg_net, see supabase/migrations/*_ical_sync_schedule.sql)
// calls this with the shared secret. Returns counts only.
export const maxDuration = 120;

function authorised(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) return false;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!authorised(request)) {
    return Response.json({ error: "unauthorised" }, { status: 401 });
  }
  const summary = await syncAllFeeds();
  return Response.json(summary);
}
