import type { Metadata } from "next";
import { Suspense } from "react";

import { ComingSoon, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireOwner } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Statements" };

async function Content() {
  await requireOwner();
  return (
    <ComingSoon title="Statements" milestone={5}>
      Your monthly statements, with every dollar and GST amount, to download as PDFs.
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
