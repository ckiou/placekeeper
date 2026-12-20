"use server";

import { draftMode } from "next/headers";
import { redirect } from "next/navigation";

import { safeNextPath } from "@/lib/auth/route-access";

/** Leaves the admin preview and returns to the same page, now showing the live text. */
export async function exitPreview(formData: FormData) {
  (await draftMode()).disable();
  redirect(safeNextPath(formData.get("path")?.toString(), "/"));
}
