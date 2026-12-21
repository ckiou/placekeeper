import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { emptyPropertyDetails, PropertyDetailsForm } from "@/components/admin/properties/property-details-form";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Add a property" };

async function Content() {
  await requireAdmin();
  return (
    <div className="mt-8 max-w-3xl rounded-(--radius-panel) border bg-card p-5 sm:p-7">
      <PropertyDetailsForm id={null} initialValues={emptyPropertyDetails} />
    </div>
  );
}

export default function Page() {
  return (
    <>
      <Link href="/admin/properties" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Properties
      </Link>
      <PageTitle description="Start with the details. Photos, fees, owners and booking links come next.">Add a property</PageTitle>
      <Suspense fallback={<PanelSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
