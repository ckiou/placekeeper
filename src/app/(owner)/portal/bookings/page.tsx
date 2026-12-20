import type { Metadata } from "next";
import { Suspense } from "react";

import { ComingSoon, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireOwner } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Bookings" };

async function Content() {
  await requireOwner();
  return (
    <ComingSoon title="Bookings" milestone={4}>
      A calendar of every stay and blocked date at your places.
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
