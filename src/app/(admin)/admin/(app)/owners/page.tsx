import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlusIcon } from "lucide-react";

import { OwnersTable } from "@/components/admin/owners/owners-table";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/dal";
import { getOwnersForAdmin } from "@/lib/owners/admin-data";

export const metadata: Metadata = { title: "Owners" };

async function Content() {
  await requireAdmin();
  return <OwnersTable rows={await getOwnersForAdmin()} />;
}

export default function Page() {
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <PageTitle description="Owners, their payout details and portal invites.">Owners</PageTitle>
        <Button asChild>
          <Link href="/admin/owners/new">
            <PlusIcon aria-hidden="true" /> Add an owner
          </Link>
        </Button>
      </div>
      <Suspense fallback={<PanelSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
