"use client";

import { usePathname } from "next/navigation";

/** Sends the current path with "Exit preview", so the admin stays on the same page. */
export function PreviewPath() {
  return <input type="hidden" name="path" value={usePathname()} />;
}
