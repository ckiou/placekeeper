import type { Metadata } from "next";
import { Suspense } from "react";

import { ComingSoon, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Leads" };

async function Content() {
  await requireAdmin();
  return (
    <ComingSoon title="Leads" milestone={2}>
      Appraisal requests from the website, with their status and your notes.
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
