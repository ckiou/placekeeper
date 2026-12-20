import type { Metadata } from "next";
import { Suspense } from "react";

import { ComingSoon, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Properties" };

async function Content() {
  await requireAdmin();
  return (
    <ComingSoon title="Properties" milestone={3}>
      Add and edit properties, photos, fees and booking links.
    </ComingSoon>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content />
    </Suspense>
  );
}
