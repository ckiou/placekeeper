import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { BlockForm } from "@/components/admin/bookings/block-form";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { getPropertyOptions } from "@/lib/bookings/admin-data";
import { emptyBlock } from "@/lib/validation/bookings";
import { idSchema } from "@/lib/validation/properties";

export const metadata: Metadata = { title: "Add a block" };

type Search = Promise<{ property?: string }>;

async function Content({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const { property } = await searchParams;
  const properties = await getPropertyOptions();
  const preset = idSchema.safeParse(property).success && properties.some((p) => p.id === property) ? property : "";
  return (
    <div className="mt-8 max-w-3xl rounded-(--radius-panel) border bg-card p-5 sm:p-7">
      <BlockForm id={null} initialValues={emptyBlock(preset)} properties={properties} />
    </div>
  );
}

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <Link href="/admin/bookings" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Bookings
      </Link>
      <PageTitle description="Owner stays, maintenance or other dates the property isn't available. The owner sees these in their calendar.">
        Add a block
      </PageTitle>
      <Suspense fallback={<PanelSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
