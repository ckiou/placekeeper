import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { blockedLabel, hatched, MonthCalendar } from "@/components/owner/month-calendar";
import { StayCard } from "@/components/owner/stay-card";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { Button } from "@/components/ui/button";
import { requireOwner } from "@/lib/auth/dal";
import { addMonths, formatMonth, isMonth } from "@/lib/bookings/calendar";
import { getOwnerMonth } from "@/lib/bookings/owner-data";
import { formatShortDateNZ, todayInNZ } from "@/lib/format";
import { getMyProperties } from "@/lib/properties/owner-data";

export const metadata: Metadata = { title: "Bookings" };

type Search = Promise<{ property?: string; month?: string }>;

async function Content({ searchParams }: { searchParams: Search }) {
  await requireOwner();
  const params = await searchParams;
  const today = todayInNZ();
  const month = isMonth(params.month) ? params.month : today.slice(0, 7);
  // RLS: only the owner's own places come back, so an unknown id falls back to the first.
  const properties = await getMyProperties();
  if (properties.length === 0) {
    return <p className="mt-8 text-muted-foreground">Your calendar appears here once PlaceKeeper has set up your places.</p>;
  }
  const property = properties.find((p) => p.id === params.property) ?? properties[0];
  const { stays, blocks } = await getOwnerMonth(property.id, month);
  const href = (m: string) => `/portal/bookings?property=${property.id}&month=${m}`;

  return (
    <>
      {properties.length > 1 && (
        <nav aria-label="Your places" className="mt-6 flex gap-2 overflow-x-auto pb-1">
          {properties.map((p) => (
            <Link
              key={p.id}
              href={`/portal/bookings?property=${p.id}&month=${month}`}
              aria-current={p.id === property.id ? "page" : undefined}
              className={`shrink-0 rounded-full border-2 border-foreground px-4 py-2 text-sm font-semibold ${p.id === property.id ? "bg-foreground text-background" : "bg-card"}`}
            >
              {p.name}
            </Link>
          ))}
        </nav>
      )}

      <section aria-labelledby="month" className="mt-6 rounded-(--radius-panel) bg-card p-3 sm:p-5">
        <div className="flex items-center justify-between gap-2 px-1 pb-3">
          <Button asChild variant="outline" size="icon-lg" aria-label={`Previous month, ${formatMonth(addMonths(month, -1))}`}>
            <Link href={href(addMonths(month, -1))}>
              <ChevronLeftIcon aria-hidden="true" />
            </Link>
          </Button>
          <h2 id="month" className="text-center text-lg font-semibold">
            {properties.length === 1 ? "" : <span className="sr-only">{property.name}, </span>}
            {formatMonth(month)}
          </h2>
          <Button asChild variant="outline" size="icon-lg" aria-label={`Next month, ${formatMonth(addMonths(month, 1))}`}>
            <Link href={href(addMonths(month, 1))}>
              <ChevronRightIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>
        <MonthCalendar month={month} stays={stays} blocks={blocks} today={today} />
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 px-1 text-sm text-muted-foreground" aria-label="Key">
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block size-4 rounded border-2 border-foreground bg-primary" /> Booked night
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block size-4 rounded border-2 border-foreground" style={hatched} /> Blocked
          </li>
          {month !== today.slice(0, 7) && (
            <li>
              <Link href={href(today.slice(0, 7))} className="font-medium text-brand underline underline-offset-4">
                Back to this month
              </Link>
            </li>
          )}
        </ul>
      </section>

      <section aria-labelledby="stays" className="mt-8">
        <h2 id="stays" className="text-xl font-semibold tracking-tight">
          Stays in {formatMonth(month)}
        </h2>
        {stays.length === 0 ? (
          <p className="mt-3 text-muted-foreground">No stays this month yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {stays.map((s) => (
              <StayCard key={s.id} stay={s} />
            ))}
          </ul>
        )}
      </section>

      {blocks.length > 0 && (
        <section aria-labelledby="blocked" className="mt-8">
          <h2 id="blocked" className="text-xl font-semibold tracking-tight">
            Blocked dates
          </h2>
          <ul className="mt-4 grid gap-3">
            {blocks.map((b) => (
              <li key={b.id} className="rounded-(--radius-panel) bg-card p-4">
                <p className="font-semibold">
                  {formatShortDateNZ(b.startsOn)} → {formatShortDateNZ(b.endsOn)}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{blockedLabel(b.reason)}</p>
                {b.note && <p className="mt-2 text-sm">{b.note}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 text-sm text-muted-foreground">
        Stays update from Airbnb and Bookabach every hour. Want to stay yourself? Contact PlaceKeeper and we&apos;ll block
        the dates. Amounts appear on your monthly statement.
      </p>
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <PageTitle description="Every booked and blocked night at your places.">Bookings</PageTitle>
      <Suspense fallback={<PanelSkeleton label="Loading your calendar…" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
