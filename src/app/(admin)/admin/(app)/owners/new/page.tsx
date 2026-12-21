import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { emptyOwnerDetails, OwnerDetailsForm } from "@/components/admin/owners/owner-details-form";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Add an owner" };

async function Content() {
  await requireAdmin();
  return (
    <div className="mt-8 max-w-3xl rounded-(--radius-panel) border bg-card p-5 sm:p-7">
      <OwnerDetailsForm id={null} initialValues={emptyOwnerDetails} />
    </div>
  );
}

export default function Page() {
  return (
    <>
      <Link href="/admin/owners" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Owners
      </Link>
      <PageTitle description="Then link them to their properties and invite them to the portal.">Add an owner</PageTitle>
      <Suspense fallback={<PanelSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
