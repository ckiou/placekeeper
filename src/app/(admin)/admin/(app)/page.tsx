import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageTitle, PanelSkeleton, StatCard } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { countBookingsNeedingAmounts } from "@/lib/bookings/admin-data";
import { formatMonth } from "@/lib/bookings/calendar";
import { getFailingFeeds } from "@/lib/bookings/feed-data";
import { formatShortDateNZ, formatSource, todayInNZ } from "@/lib/format";
import { countStatementsToIssue } from "@/lib/statements/admin-data";
import { previousMonth } from "@/lib/statements/calculate";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

async function Dashboard() {
  const user = await requireAdmin();
  const supabase = await createClient();
  const today = todayInNZ();
  const lastMonth = previousMonth(today);

  const [properties, owners, upcoming, leads, arrivals, needingAmounts, failingFeeds, toIssue] = await Promise.all([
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
    countBookingsNeedingAmounts(today),
    getFailingFeeds(),
    countStatementsToIssue(lastMonth),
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

      {(needingAmounts > 0 || failingFeeds.length > 0 || toIssue > 0) && (
        <section aria-labelledby="to-do" className="mt-10">
          <h2 id="to-do" className="text-2xl font-semibold tracking-tight">
            To do
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {needingAmounts > 0 && (
              <li className="rounded-(--radius-panel) border-2 border-foreground bg-card p-5">
                <p className="font-semibold">
                  {needingAmounts} booking{needingAmounts === 1 ? " needs" : "s need"} amounts
                </p>
                <p className="mt-1 text-sm text-muted-foreground">Stays that have started, ready for their payout figures.</p>
                <Link href="/admin/bookings?view=list&amounts=needed" className="mt-3 inline-block font-medium text-brand underline underline-offset-4">
                  Enter amounts
                </Link>
              </li>
            )}
            {toIssue > 0 && (
              <li className="rounded-(--radius-panel) border-2 border-foreground bg-card p-5">
                <p className="font-semibold">
                  {toIssue} statement{toIssue === 1 ? "" : "s"} to issue for {formatMonth(lastMonth)}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">Owners with stays that checked out last month.</p>
                <Link href={`/admin/statements?month=${lastMonth}`} className="mt-3 inline-block font-medium text-brand underline underline-offset-4">
                  Prepare statements
                </Link>
              </li>
            )}
            {failingFeeds.length > 0 && (
              <li className="rounded-(--radius-panel) border-2 border-foreground bg-card p-5">
                <p className="font-semibold">
                  {failingFeeds.length} calendar import{failingFeeds.length === 1 ? "" : "s"} failing
                </p>
                <ul className="mt-1 text-sm text-muted-foreground">
                  {failingFeeds.slice(0, 3).map((f) => (
                    <li key={`${f.propertyId}-${f.channel}`}>
                      <Link
                        href={`/admin/properties/${f.propertyId}#calendar-imports`}
                        className="font-medium text-brand underline underline-offset-4"
                      >
                        {f.propertyName}, {formatSource(f.channel)}
                      </Link>
                      : {f.error}
                    </li>
                  ))}
                </ul>
              </li>
            )}
          </ul>
        </section>
      )}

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
          <Link href="/admin/bookings" className="font-medium text-brand underline underline-offset-4">
            All bookings and the calendar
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
