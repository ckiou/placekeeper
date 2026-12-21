import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ConstructionIcon } from "lucide-react";

import { ListingLinks } from "@/components/owner/booking-links";
import { StayCard } from "@/components/owner/stay-card";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { PropertyPhoto } from "@/components/site/property-photo";
import { requireOwner } from "@/lib/auth/dal";
import { formatMonth } from "@/lib/bookings/calendar";
import { getNextStays, getNightsBookedInMonth } from "@/lib/bookings/owner-data";
import { todayInNZ } from "@/lib/format";
import { getMyProperties } from "@/lib/properties/owner-data";

export const metadata: Metadata = { title: "Home" };

function ComingTile({ label, milestone, children }: { label: string; milestone: number; children: React.ReactNode }) {
  return (
    <div className="rounded-(--radius-panel) bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 flex items-center gap-2 font-semibold">
        <ConstructionIcon aria-hidden="true" className="size-4" /> Arrives in Milestone {milestone}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

async function OwnerHome() {
  const owner = await requireOwner();
  const today = todayInNZ();
  const month = today.slice(0, 7);

  // RLS limits every read to this owner's properties.
  const [properties, stays, booked] = await Promise.all([
    getMyProperties(),
    getNextStays(today, 5),
    getNightsBookedInMonth(month),
  ]);

  return (
    <>
      <PageTitle description="Your places and what's coming up.">Kia ora, {owner.ownerName}</PageTitle>

      <section aria-labelledby="places" className="mt-8">
        <h2 id="places" className="text-xl font-semibold tracking-tight">
          Your places
        </h2>
        {properties.length === 0 ? (
          <p className="mt-4 text-muted-foreground">Your places appear here once PlaceKeeper has set them up.</p>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {properties.map((p) => (
              <li key={p.id} className="overflow-hidden rounded-(--radius-panel) bg-card">
                <PropertyPhoto photo={p.cover} region={p.region} name={p.name} className="aspect-[16/10] rounded-none" />
                <div className="grid gap-2 p-4">
                  <h3 className="text-lg font-semibold">
                    <Link href={`/portal/properties/${p.id}`} className="underline-offset-4 hover:underline">
                      {p.name}
                    </Link>
                  </h3>
                  <p className="text-sm text-muted-foreground">{p.location}</p>
                  <ListingLinks links={p.links} property={p.name} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="upcoming" className="mt-10">
        <h2 id="upcoming" className="text-xl font-semibold tracking-tight">
          Upcoming stays
        </h2>
        {stays.length > 0 ? (
          <ul className="mt-4 grid gap-3">
            {stays.map((s) => (
              <StayCard key={s.id} stay={s} showProperty={properties.length > 1} />
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-muted-foreground">No upcoming stays yet.</p>
        )}
      </section>

      <section aria-label="This month" className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="rounded-(--radius-panel) bg-card p-5">
          <p className="text-sm text-muted-foreground">Nights booked in {formatMonth(month)}</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">{booked.nights}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {booked.stays} {booked.stays === 1 ? "stay" : "stays"} ·{" "}
            <Link href="/portal/bookings" className="font-medium text-brand underline underline-offset-4">
              See the calendar
            </Link>
          </p>
        </div>
        <ComingTile label="Next statement" milestone={5}>
          Monthly statements with a PDF to download.
        </ComingTile>
      </section>
    </>
  );
}

export default function OwnerHomePage() {
  return (
    <Suspense fallback={<PanelSkeleton label="Loading your portal…" />}>
      <OwnerHome />
    </Suspense>
  );
}
