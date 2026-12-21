import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { ManualBookingForm } from "@/components/admin/bookings/booking-forms";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { getPropertyOptions } from "@/lib/bookings/admin-data";
import { emptyManualBooking } from "@/lib/validation/bookings";
import { idSchema } from "@/lib/validation/properties";

export const metadata: Metadata = { title: "Add a booking" };

type Search = Promise<{ property?: string }>;

async function Content({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const { property } = await searchParams;
  const properties = await getPropertyOptions();
  const preset = idSchema.safeParse(property).success && properties.some((p) => p.id === property) ? property : "";
  return (
    <div className="mt-8 max-w-3xl rounded-(--radius-panel) border bg-card p-5 sm:p-7">
      <ManualBookingForm id={null} initialValues={emptyManualBooking(preset)} properties={properties} />
    </div>
  );
}

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <Link href="/admin/bookings" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Bookings
      </Link>
      <PageTitle description="For stays booked by phone, email or a repeat guest. Airbnb and Bookabach stays import by themselves.">
        Add a booking
      </PageTitle>
      <Suspense fallback={<PanelSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
