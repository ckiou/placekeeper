import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import {
  BookingAmountsForm,
  BookingStatusButton,
  ImportedBookingForm,
  ManualBookingForm,
} from "@/components/admin/bookings/booking-forms";
import { EditorSection } from "@/components/admin/form-field";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { getBookingForAdmin, getPropertyOptions } from "@/lib/bookings/admin-data";
import { formatNZD, formatSource, formatStay, formatTimestampNZ } from "@/lib/format";
import { idSchema } from "@/lib/validation/properties";

export const metadata: Metadata = { title: "Booking" };

async function Content({ params }: PageProps<"/admin/bookings/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [b, properties] = await Promise.all([getBookingForAdmin(id), getPropertyOptions()]);
  if (!b) notFound();
  const cancelled = b.status === "cancelled";

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <PageTitle description={`${b.propertyName} · ${formatStay(b.checkIn, b.checkOut)} · Booked on ${formatSource(b.source)}`}>
          {b.guest ? `${b.guest}’s stay` : "Booking"}
        </PageTitle>
        {cancelled && (
          <span className="rounded-full border-2 border-foreground bg-primary px-2.5 py-0.5 text-xs font-semibold">Cancelled</span>
        )}
      </div>

      <div className="mt-8 grid max-w-3xl gap-8">
        <EditorSection
          id="details"
          title="Details"
          description={
            b.imported
              ? `Imported from the ${formatSource(b.source)} calendar. The dates follow ${formatSource(b.source)} and update with each import; the name, guests and note are yours to change.`
              : undefined
          }
        >
          {b.imported ? (
            <>
              <p className="mb-5 font-semibold">{formatStay(b.checkIn, b.checkOut)}</p>
              <ImportedBookingForm id={b.id} initialValues={b.importedValues} />
            </>
          ) : (
            <ManualBookingForm
              id={b.id}
              initialValues={b.manual}
              properties={properties.some((p) => p.id === b.propertyId) ? properties : [{ id: b.propertyId, name: b.propertyName }, ...properties]}
            />
          )}
        </EditorSection>

        <EditorSection
          id="amounts"
          title="Amounts"
          description={
            b.amountsEnteredAt ? (
              <>
                Last saved {formatTimestampNZ(b.amountsEnteredAt)}.
                {b.storedGst?.gross != null && <> GST on the total: {formatNZD(b.storedGst.gross)}.</>} Owners don&apos;t
                see amounts until their statement.
              </>
            ) : (
              "From the booking site's payout report. Owners don't see amounts until their statement."
            )
          }
        >
          <BookingAmountsForm id={b.id} initialValues={b.amounts} />
        </EditorSection>

        <EditorSection
          id="status"
          title={cancelled ? "Restore this booking" : "Cancel this booking"}
          description={
            b.imported
              ? cancelled
                ? "It disappeared from the booking site's calendar before check-in. If it comes back, the import restores it."
                : `Cancel it on ${formatSource(b.source)}: the next import marks it cancelled here.`
              : undefined
          }
        >
          {b.imported ? null : <BookingStatusButton id={b.id} cancelled={cancelled} />}
        </EditorSection>
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/admin/bookings/[id]">) {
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
