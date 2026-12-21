import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { BlockForm, DeleteBlockButton } from "@/components/admin/bookings/block-form";
import { EditorSection } from "@/components/admin/form-field";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { getBlockForAdmin, getPropertyOptions } from "@/lib/bookings/admin-data";
import { formatDateNZ, formatSource } from "@/lib/format";
import { idSchema } from "@/lib/validation/properties";

export const metadata: Metadata = { title: "Block" };

async function Content({ params }: PageProps<"/admin/bookings/blocks/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [block, properties] = await Promise.all([getBlockForAdmin(id), getPropertyOptions()]);
  if (!block) notFound();

  if (block.imported) {
    const site = block.source ? formatSource(block.source) : "the booking site";
    return (
      <>
        <PageTitle description={block.propertyName}>Not available on {site}</PageTitle>
        <div className="mt-8 max-w-3xl rounded-(--radius-panel) border bg-card p-5 sm:p-7">
          <p>
            {formatDateNZ(block.startsOn)} to {formatDateNZ(block.endsOn)}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            These dates are closed in the {site} calendar, so they came in with the import. To
            change them, change them on {site}; the next import follows.
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <PageTitle description={block.propertyName}>Block</PageTitle>
      <div className="mt-8 grid max-w-3xl gap-8">
        <EditorSection id="block" title="Dates and reason">
          <BlockForm id={block.id} initialValues={block.values} properties={properties} />
        </EditorSection>
        <EditorSection id="delete" title="Delete this block">
          <DeleteBlockButton id={block.id} />
        </EditorSection>
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/admin/bookings/blocks/[id]">) {
  return (
    <>
      <Link href="/admin/bookings" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Bookings
      </Link>
      <Suspense fallback={<PanelSkeleton />}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
