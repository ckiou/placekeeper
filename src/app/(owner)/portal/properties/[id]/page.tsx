import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { ListingLinks } from "@/components/owner/booking-links";
import { StayCard } from "@/components/owner/stay-card";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { PropertyPhoto } from "@/components/site/property-photo";
import { requireOwner } from "@/lib/auth/dal";
import { getNextStays } from "@/lib/bookings/owner-data";
import { formatNZD, todayInNZ } from "@/lib/format";
import { getMyProperty } from "@/lib/properties/owner-data";
import { bpsToPercent, idSchema } from "@/lib/validation/properties";

export const metadata: Metadata = { title: "Your property" };

async function Content({ params }: PageProps<"/portal/properties/[id]">) {
  await requireOwner();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  // RLS: an owner can read only their own properties, so anyone else's is "not found".
  const [p, stays] = await Promise.all([getMyProperty(id), getNextStays(todayInNZ(), 3, id)]);
  if (!p) notFound();

  const size = [
    p.sleeps !== null && `Sleeps ${p.sleeps}`,
    p.bedrooms !== null && `${p.bedrooms} ${p.bedrooms === 1 ? "bedroom" : "bedrooms"}`,
    p.bathrooms !== null && `${p.bathrooms} ${p.bathrooms === 1 ? "bathroom" : "bathrooms"}`,
  ].filter(Boolean);
  const share = p.property_owners[0]?.share_bps;

  const details: [string, React.ReactNode][] = [
    ["Address", [p.address_line, p.suburb, p.town].filter(Boolean).join(", ") || "–"],
    ["Size", size.join(" · ") || "–"],
    ["Your share", share ? `${bpsToPercent(share)}%` : "–"],
    ["Management fee", p.management_fee_bps !== null ? `${bpsToPercent(p.management_fee_bps)}% of booking income` : "Not set yet"],
    [
      "Cleaning fee",
      p.cleaning_fee_cents !== null
        ? `${formatNZD(p.cleaning_fee_cents)} per stay (incl. ${formatNZD(p.cleaning_fee_gst_cents ?? 0)} GST)`
        : "Not set yet",
    ],
    ["On our website", p.show_on_website ? <Link key="w" href={`/properties/${p.slug}`} className="text-brand underline underline-offset-4">Yes, view it</Link> : "No"],
  ];

  return (
    <>
      <PageTitle description={p.location}>{p.name}</PageTitle>
      <PropertyPhoto photo={p.photos[0] ?? null} slug={p.slug} region={p.region} name={p.name} className="mt-6 aspect-[16/10]" priority />
      {p.photos.length > 1 && (
        <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4" aria-label="More photos">
          {p.photos.slice(1).map((photo) => (
            <li key={photo.url}>
              <PropertyPhoto photo={photo} slug={p.slug} region={p.region} name={p.name} className="aspect-square" />
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="next-stays" className="mt-8">
        <h2 id="next-stays" className="text-xl font-semibold tracking-tight">
          Next stays
        </h2>
        {stays.length === 0 ? (
          <p className="mt-3 text-muted-foreground">No upcoming stays yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {stays.map((s) => (
              <StayCard key={s.id} stay={s} />
            ))}
          </ul>
        )}
        <Link
          href={`/portal/bookings?property=${p.id}`}
          className="mt-4 inline-block font-medium text-brand underline underline-offset-4"
        >
          See the calendar for {p.name}
        </Link>
      </section>

      <section aria-labelledby="details" className="mt-8 rounded-(--radius-panel) bg-card p-5">
        <h2 id="details" className="text-xl font-semibold tracking-tight">
          Details
        </h2>
        <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
          {details.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="font-semibold">{label}</dt>
              <dd className="break-words text-muted-foreground sm:text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
        {p.links.length > 0 && (
          <>
            <h3 className="mt-6 font-semibold">Listings</h3>
            <div className="mt-2">
              <ListingLinks links={p.links} property={p.name} />
            </div>
          </>
        )}
        <p className="mt-6 text-sm text-muted-foreground">Something to change? Contact PlaceKeeper and we&apos;ll update it.</p>
      </section>
    </>
  );
}

export default function Page(props: PageProps<"/portal/properties/[id]">) {
  return (
    <>
      <Link href="/portal" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Home
      </Link>
      <Suspense fallback={<PanelSkeleton />}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
