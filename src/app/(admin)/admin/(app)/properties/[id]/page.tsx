import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon, ArrowUpRightIcon } from "lucide-react";

import { EditorSection } from "@/components/admin/form-field";
import { AccessForm } from "@/components/admin/properties/access-form";
import { ArchiveButton } from "@/components/admin/properties/archive-button";
import { BookingLinksForm } from "@/components/admin/properties/booking-links-form";
import { PhotoManager } from "@/components/admin/properties/photo-manager";
import { PropertyDetailsForm } from "@/components/admin/properties/property-details-form";
import { PropertyFeesForm } from "@/components/admin/properties/property-fees-form";
import { PropertyOwnersForm } from "@/components/admin/properties/property-owners-form";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { getPropertyForAdmin } from "@/lib/properties/admin-data";
import { idSchema } from "@/lib/validation/properties";

export const metadata: Metadata = { title: "Property" };

async function Content({ params }: PageProps<"/admin/properties/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const p = await getPropertyForAdmin(id);
  if (!p) notFound();

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <PageTitle>{p.name}</PageTitle>
        {p.archived ? (
          <span className="rounded-full border-2 border-foreground bg-secondary px-2.5 py-0.5 text-xs font-semibold">Archived</span>
        ) : p.showOnWebsite ? (
          <Link
            href={`/properties/${p.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand underline underline-offset-4"
          >
            View on the website <ArrowUpRightIcon aria-hidden="true" className="size-4" />
            <span className="sr-only">(opens in a new tab)</span>
          </Link>
        ) : (
          <span className="rounded-full border px-2.5 py-0.5 text-xs font-semibold">Not on the website</span>
        )}
      </div>

      <div className="mt-8 grid gap-8">
        <EditorSection id="details" title="Details">
          <PropertyDetailsForm id={p.id} initialValues={p.details} />
        </EditorSection>
        <EditorSection id="photos" title="Photos" description="The cover photo leads on the website and in the owner's portal.">
          <PhotoManager propertyId={p.id} photos={p.photos} />
        </EditorSection>
        <EditorSection id="fees" title="Fees">
          <PropertyFeesForm id={p.id} initialValues={p.fees} />
        </EditorSection>
        <EditorSection id="owners" title="Owners" description="Owners see this property, its bookings and statements in their portal.">
          <PropertyOwnersForm id={p.id} initialValues={p.owners} ownerOptions={p.ownerOptions} />
        </EditorSection>
        <EditorSection id="links" title="Booking links" description="Shown as “Book on …” buttons on the website.">
          <BookingLinksForm id={p.id} initialValues={p.links} />
        </EditorSection>
        <EditorSection
          id="access"
          title="Access"
          description="Only admins see these. Encrypted when saved; never shown to owners or guests."
        >
          <AccessForm id={p.id} saved={p.accessSaved} />
        </EditorSection>
        <EditorSection id="archive" title={p.archived ? "Archived" : "Archive"}>
          <ArchiveButton id={p.id} archived={p.archived} />
        </EditorSection>
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/admin/properties/[id]">) {
  return (
    <>
      <Link href="/admin/properties" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Properties
      </Link>
      <Suspense fallback={<PanelSkeleton />}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
