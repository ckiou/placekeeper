import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ConstructionIcon } from "lucide-react";

import { ListingLinks } from "@/components/owner/booking-links";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { PropertyPhoto } from "@/components/site/property-photo";
import { requireOwner } from "@/lib/auth/dal";
import { formatShortDateNZ, formatSource, todayInNZ } from "@/lib/format";
import { getMyProperties } from "@/lib/properties/owner-data";
import { createClient } from "@/lib/supabase/server";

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
  const supabase = await createClient();
  const today = todayInNZ();

  // RLS limits both reads to this owner's properties.
  const [properties, { data: stays }] = await Promise.all([
    getMyProperties(),
    supabase
      .from("bookings")
      .select("id, check_in, check_out, nights, guests, source, guest_first_name, properties(name)")
      .eq("status", "confirmed")
      .gte("check_out", today)
      .order("check_in")
      .limit(5),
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
        {stays && stays.length > 0 ? (
          <ul className="mt-4 grid gap-3">
            {stays.map((s) => (
              <li key={s.id} className="rounded-(--radius-panel) bg-card p-4">
                <p className="font-semibold">
                  {formatShortDateNZ(s.check_in)} → {formatShortDateNZ(s.check_out)}
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    · {s.nights} {s.nights === 1 ? "night" : "nights"}
                  </span>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {s.properties?.name} · {s.guest_first_name ?? "Guest"}
                  {s.guests ? ` (${s.guests})` : ""} · {formatSource(s.source)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-muted-foreground">No upcoming stays yet.</p>
        )}
      </section>

      <section aria-label="Coming soon" className="mt-10 grid gap-4 sm:grid-cols-2">
        <ComingTile label="Nights booked this month" milestone={4}>
          Booking calendars sync from Airbnb and Bookabach.
        </ComingTile>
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
