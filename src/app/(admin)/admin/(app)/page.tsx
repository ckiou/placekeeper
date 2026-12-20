import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageTitle, PanelSkeleton, StatCard } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { formatShortDateNZ, formatSource, todayInNZ } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

async function Dashboard() {
  const user = await requireAdmin();
  const supabase = await createClient();
  const today = todayInNZ();

  const [properties, owners, upcoming, leads, arrivals] = await Promise.all([
    supabase.from("properties").select("id", { count: "exact", head: true }).is("archived_at", null),
    supabase.from("owners").select("id", { count: "exact", head: true }),
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("status", "confirmed")
      .gte("check_in", today),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase
      .from("bookings")
      .select("id, check_in, nights, source, guest_first_name, properties(name)")
      .eq("status", "confirmed")
      .gte("check_in", today)
      .order("check_in")
      .limit(6),
  ]);

  return (
    <>
      <PageTitle description="Everything across PlaceKeeper at a glance.">
        Kia ora{user.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}
      </PageTitle>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Properties" value={properties.count ?? 0} />
        <StatCard label="Owners" value={owners.count ?? 0} />
        <StatCard label="Upcoming stays" value={upcoming.count ?? 0} />
        <StatCard label="New leads" value={leads.count ?? 0} />
      </div>

      <section aria-labelledby="arrivals" className="mt-10">
        <h2 id="arrivals" className="text-2xl font-semibold tracking-tight">
          Next arrivals
        </h2>
        {arrivals.data && arrivals.data.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-(--radius-panel) bg-card">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">The next confirmed stays across all properties</caption>
              <thead>
                <tr className="border-b-2 border-foreground">
                  <th scope="col" className="px-4 py-3 font-semibold">Arrives</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Property</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Nights</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Guest</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Booked on</th>
                </tr>
              </thead>
              <tbody>
                {arrivals.data.map((b) => (
                  <tr key={b.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 whitespace-nowrap">{formatShortDateNZ(b.check_in)}</td>
                    <td className="px-4 py-3">{b.properties?.name}</td>
                    <td className="px-4 py-3 tabular-nums">{b.nights}</td>
                    <td className="px-4 py-3">{b.guest_first_name ?? "–"}</td>
                    <td className="px-4 py-3">{formatSource(b.source)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-muted-foreground">No upcoming stays yet.</p>
        )}
        <p className="mt-4 text-sm text-muted-foreground">
          The full calendar arrives in Milestone 4.{" "}
          <Link href="/admin/bookings" className="font-medium text-brand underline underline-offset-4">
            Bookings
          </Link>
        </p>
      </section>
    </>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<PanelSkeleton label="Loading the dashboard…" />}>
      <Dashboard />
    </Suspense>
  );
}
