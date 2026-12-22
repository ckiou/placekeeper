import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangleIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "lucide-react";

import { BookingsTable } from "@/components/admin/bookings/bookings-table";
import { Timeline } from "@/components/admin/bookings/timeline";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/dal";
import { getBookingList, getTimeline } from "@/lib/bookings/admin-data";
import { addDays, isIsoDate, weekStart } from "@/lib/bookings/calendar";
import { getFailingFeeds } from "@/lib/bookings/feed-data";
import { formatDateNZ, formatSource, todayInNZ } from "@/lib/format";

export const metadata: Metadata = { title: "Bookings" };

const DAYS = 28;

type Search = Promise<{ view?: string; start?: string; amounts?: string }>;

function ViewTabs({ view, start }: { view: "calendar" | "list"; start: string }) {
  const tab = (v: "calendar" | "list", label: string) => (
    <Link
      href={v === "calendar" ? `/admin/bookings?view=calendar&start=${start}` : "/admin/bookings?view=list"}
      aria-current={view === v ? "page" : undefined}
      className={`flex min-h-10 items-center border-b-2 px-3.5 text-sm font-semibold ${view === v ? "border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Bookings view" className="flex gap-1">
      {tab("calendar", "Calendar")}
      {tab("list", "List")}
    </nav>
  );
}

async function FailingFeeds() {
  const failing = await getFailingFeeds();
  if (failing.length === 0) return null;
  return (
    <div role="alert" data-tone="attention" className="mb-6 rounded-(--radius-panel) p-4">
      <p className="flex items-center gap-2 font-semibold">
        <AlertTriangleIcon aria-hidden="true" className="size-5" /> Some calendars didn&apos;t import
      </p>
      <ul className="mt-2 grid gap-1 text-sm">
        {failing.map((f) => (
          <li key={`${f.propertyId}-${f.channel}`}>
            <Link href={`/admin/properties/${f.propertyId}#calendar-imports`} className="font-medium text-brand underline underline-offset-4">
              {f.propertyName}, {formatSource(f.channel)}
            </Link>
            : {f.error}
          </li>
        ))}
      </ul>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const params = await searchParams;
  const today = todayInNZ();
  const view = params.view === "list" ? "list" : "calendar";
  const start = weekStart(isIsoDate(params.start) ? params.start : today);

  return (
    <>
      <FailingFeeds />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <ViewTabs view={view} start={start} />
        {view === "calendar" && (
          <nav aria-label="Calendar weeks" className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/admin/bookings?view=calendar&start=${addDays(start, -7)}`}>
                <ChevronLeftIcon aria-hidden="true" /> Previous week
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/admin/bookings?view=calendar&start=${weekStart(today)}`}>Today</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/admin/bookings?view=calendar&start=${addDays(start, 7)}`}>
                Next week <ChevronRightIcon aria-hidden="true" />
              </Link>
            </Button>
          </nav>
        )}
      </div>
      {view === "calendar" ? (
        <>
          <h2 className="mb-3 text-lg font-semibold">
            {formatDateNZ(start)} to {formatDateNZ(addDays(start, DAYS - 1))}
          </h2>
          <Timeline rows={await getTimeline(start, DAYS)} start={start} days={DAYS} today={today} />
        </>
      ) : (
        <BookingsTable rows={await getBookingList()} today={today} initialNeedsAmounts={params.amounts === "needed"} />
      )}
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <PageTitle description="Stays imported from Airbnb and Bookabach, bookings you add, and owner stays.">
          Bookings
        </PageTitle>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/admin/bookings/blocks/new">
              <PlusIcon aria-hidden="true" /> Add block
            </Link>
          </Button>
          <Button asChild>
            <Link href="/admin/bookings/new">
              <PlusIcon aria-hidden="true" /> Add booking
            </Link>
          </Button>
        </div>
      </div>
      <Suspense fallback={<PanelSkeleton label="Loading bookings…" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
