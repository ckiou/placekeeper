import type { Metadata } from "next";
import { Suspense } from "react";

import { ComingSoon, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Owners" };

async function Content() {
  await requireAdmin();
  return (
    <ComingSoon title="Owners" milestone={3}>
      Add owners, link them to their properties and send portal invites.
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
