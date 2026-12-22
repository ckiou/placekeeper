import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { SourceLabel } from "@/components/admin/bookings/source-label";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/dal";
import { countBookingsNeedingAmounts } from "@/lib/bookings/admin-data";
import { formatMonth } from "@/lib/bookings/calendar";
import { getFailingFeeds } from "@/lib/bookings/feed-data";
import { formatShortDateNZ, formatSource, todayInNZ } from "@/lib/format";
import { countStatementsToIssue } from "@/lib/statements/admin-data";
import { previousMonth } from "@/lib/statements/calculate";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-secondary px-4.5 py-3.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold text-brand">{value}</dd>
    </div>
  );
}

/** One thing waiting for the admin, with the button that starts it. */
function ToDo({
  title,
  action,
  children,
}: {
  title: string;
  action?: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-col items-start rounded-(--radius-panel) bg-card p-4.5">
      <p className="flex gap-2.5 font-semibold">
        <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-attention" />
        {title}
      </p>
      <div className="mt-1.5 text-sm text-muted-foreground">{children}</div>
      {action && (
        <Button asChild className="mt-3.5">
          <Link href={action.href}>{action.label}</Link>
        </Button>
      )}
    </li>
  );
}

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

  const hasToDo = needingAmounts > 0 || toIssue > 0 || failingFeeds.length > 0;

  return (
    <>
      <PageTitle description="Everything across PlaceKeeper at a glance.">
        Kia ora{user.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}
      </PageTitle>

      <dl className="mt-7 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Stat label="Properties" value={properties.count ?? 0} />
        <Stat label="Owners" value={owners.count ?? 0} />
        <Stat label="Upcoming stays" value={upcoming.count ?? 0} />
        <Stat label="New leads" value={leads.count ?? 0} />
      </dl>

      <div className={hasToDo ? "mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_17.5rem]" : "mt-8"}>
        {hasToDo && (
          <section aria-labelledby="to-do" className="xl:order-last">
            <h2 id="to-do">To do</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              {needingAmounts > 0 && (
                <ToDo
                  title={`${needingAmounts} booking${needingAmounts === 1 ? " needs" : "s need"} amounts`}
                  action={{ href: "/admin/bookings?view=list&amounts=needed", label: "Enter amounts" }}
                >
                  <p>Stays that have started, ready for their payout figures.</p>
                </ToDo>
              )}
              {toIssue > 0 && (
                <ToDo
                  title={`${toIssue} statement${toIssue === 1 ? "" : "s"} to issue for ${formatMonth(lastMonth)}`}
                  action={{ href: `/admin/statements?month=${lastMonth}`, label: "Prepare statements" }}
                >
                  <p>Owners with stays that checked out last month.</p>
                </ToDo>
              )}
              {failingFeeds.length > 0 && (
                <ToDo title={`${failingFeeds.length} calendar import${failingFeeds.length === 1 ? "" : "s"} failing`}>
                  <ul className="grid gap-1">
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
                </ToDo>
              )}
            </ul>
          </section>
        )}

        <section aria-labelledby="arrivals" className="min-w-0">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="arrivals">Next arrivals</h2>
            <Link href="/admin/bookings" className="text-sm font-semibold text-brand underline underline-offset-4">
              All bookings
            </Link>
          </div>
          {arrivals.data && arrivals.data.length > 0 ? (
            <>
              {/* Phones: a list, so nothing runs off the side. */}
              <ul className="mt-3 divide-y rounded-(--radius-panel) bg-card md:hidden">
                {arrivals.data.map((b) => (
                  <li key={b.id} className="grid gap-1 px-4 py-3 text-sm">
                    <span className="flex justify-between gap-3">
                      <span className="font-semibold">{b.properties?.name}</span>
                      <span className="whitespace-nowrap">{formatShortDateNZ(b.check_in)}</span>
                    </span>
                    <span className="flex justify-between gap-3 text-muted-foreground">
                      <span>
                        {b.guest_first_name ?? "Guest"}, {b.nights} night{b.nights === 1 ? "" : "s"}
                      </span>
                      <SourceLabel source={b.source} />
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 hidden overflow-x-auto rounded-(--radius-panel) bg-card md:block">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">The next confirmed stays across all properties</caption>
                  <thead>
                    <tr className="border-b">
                      <th scope="col" className="px-4 py-3">Arrives</th>
                      <th scope="col" className="px-4 py-3">Property</th>
                      <th scope="col" className="px-4 py-3 text-right">Nights</th>
                      <th scope="col" className="py-3 pr-4 pl-7">Guest</th>
                      <th scope="col" className="px-4 py-3">Booked on</th>
                    </tr>
                  </thead>
                  <tbody>
                    {arrivals.data.map((b) => (
                      <tr key={b.id} className="border-b border-border last:border-0">
                        <td className="px-4 py-3 whitespace-nowrap">{formatShortDateNZ(b.check_in)}</td>
                        <td className="px-4 py-3 font-semibold">{b.properties?.name}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{b.nights}</td>
                        <td className="py-3 pr-4 pl-7">{b.guest_first_name ?? "–"}</td>
                        <td className="px-4 py-3">
                          <SourceLabel source={b.source} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="mt-3 text-muted-foreground">No upcoming stays yet.</p>
          )}
        </section>
      </div>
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
