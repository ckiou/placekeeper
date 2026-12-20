import type { Metadata } from "next";
import { Suspense } from "react";

import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireOwner } from "@/lib/auth/dal";
import { formatShortDateNZ, formatSource, todayInNZ } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Home" };

async function OwnerHome() {
  const owner = await requireOwner();
  const supabase = await createClient();
  const today = todayInNZ();

  // RLS limits both queries to this owner's properties.
  const [{ data: properties }, { data: stays }] = await Promise.all([
    supabase.from("properties").select("id, name, town, region").is("archived_at", null).order("name"),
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

      <section aria-labelledby="upcoming" className="mt-8">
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

      <section aria-labelledby="places" className="mt-10">
        <h2 id="places" className="text-xl font-semibold tracking-tight">
          Your places
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {properties?.map((p) => (
            <li key={p.id} className="rounded-(--radius-panel) bg-card p-4">
              <p className="font-semibold">{p.name}</p>
              <p className="text-sm text-muted-foreground">
                {p.town}, {p.region}
              </p>
            </li>
          ))}
        </ul>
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
