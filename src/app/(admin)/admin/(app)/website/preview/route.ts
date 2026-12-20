import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { requireAdmin } from "@/lib/auth/dal";
import { pages } from "@/lib/content/sections";

/**
 * Turns on Draft Mode (admins only), then opens the page with the latest drafts.
 * /admin/website/preview?page=home  or  /admin/website/preview?guide=my-slug
 * Only known website paths are allowed, so this can't redirect anywhere else.
 */
export async function GET(request: NextRequest) {
  await requireAdmin();

  const params = request.nextUrl.searchParams;
  const guide = params.get("guide");
  const page = pages.find((p) => p.key === params.get("page"));

  let target = "/";
  if (guide && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(guide)) target = `/guides/${guide}`;
  else if (page) target = page.path;

  (await draftMode()).enable();
  redirect(target);
}
