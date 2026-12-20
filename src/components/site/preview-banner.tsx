import { draftMode } from "next/headers";
import { EyeIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { exitPreview } from "@/lib/content/preview-actions";
import { PreviewPath } from "./preview-path";

/** Shown at the top of the website while an admin previews unpublished changes. */
export async function PreviewBanner() {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return null;
  return (
    <div className="border-b-2 border-foreground bg-primary text-primary-foreground">
      <form
        action={exitPreview}
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-2.5 text-sm font-semibold sm:px-8"
      >
        <p className="flex items-center gap-2">
          <EyeIcon aria-hidden="true" className="size-4" />
          Preview: you&apos;re seeing unpublished changes. Visitors still see the live website.
        </p>
        <PreviewPath />
        <Button type="submit" size="sm" variant="outline" className="bg-background text-foreground">
          Exit preview
        </Button>
      </form>
    </div>
  );
}
