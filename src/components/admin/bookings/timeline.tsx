import Link from "next/link";
import { AlertTriangleIcon } from "lucide-react";

import { addDays, dateRange, daysBetween } from "@/lib/bookings/calendar";
import type { TimelineRow } from "@/lib/bookings/admin-data";
import { formatDateNZ, formatShortDateNZ, formatSource } from "@/lib/format";
import { blockReasonLabels } from "@/lib/validation/bookings";

const blockLabel = (reason: string) =>
  reason === "channel_unavailable"
    ? "Not available on a booking site"
    : (blockReasonLabels[reason as keyof typeof blockReasonLabels] ?? "Blocked");

const nightsLabel = (n: number) => `${n} night${n === 1 ? "" : "s"}`;

function itemLabel(propertyName: string, item: TimelineRow["items"][number]) {
  const dates = `${formatDateNZ(item.start)} to ${formatDateNZ(item.end)}, ${nightsLabel(daysBetween(item.start, item.end))}`;
  const clash = item.clash ? ". Overlaps another stay or block" : "";
  if (item.kind === "stay") {
    return `${propertyName}, ${item.guest ?? "Guest"}, ${formatSource(item.source)}, ${dates}${clash}`;
  }
  return `${propertyName}, ${blockLabel(item.reason)}, ${dates}${clash}`;
}

const itemHref = (item: TimelineRow["items"][number]) =>
  item.kind === "stay" ? `/admin/bookings/${item.id}` : `/admin/bookings/blocks/${item.id}`;

const hatched = {
  backgroundImage:
    "repeating-linear-gradient(135deg, var(--secondary) 0 6px, color-mix(in srgb, var(--input) 35%, var(--secondary)) 6px 8px)",
};

/**
 * Every property's stays (coral) and blocks (hatched sand) across `days` days from `start`.
 * Wide screens get a grid with a column per day; phones get the same items as a list.
 */
export function Timeline({ rows, start, days, today }: { rows: TimelineRow[]; start: string; days: number; today: string }) {
  const dates = dateRange(start, days);
  const end = addDays(start, days);
  const columns = `minmax(10rem, 14rem) repeat(${days}, minmax(1.75rem, 1fr))`;

  return (
    <>
      {/* Wide screens: the grid. */}
      <div className="hidden overflow-x-auto rounded-(--radius-panel) bg-card p-4 md:block">
        <div role="table" aria-label={`Bookings from ${formatDateNZ(start)} to ${formatDateNZ(addDays(end, -1))}`} className="min-w-[56rem]">
          <div role="rowgroup">
            <div role="row" className="grid border-b-2 border-foreground pb-2" style={{ gridTemplateColumns: columns }}>
              <span role="columnheader" className="text-sm font-semibold">
                Property
              </span>
              {dates.map((d) => {
                const day = new Date(`${d}T00:00:00Z`);
                const weekday = day.toLocaleDateString("en-NZ", { weekday: "narrow", timeZone: "UTC" });
                const isMonday = day.getUTCDay() === 1;
                return (
                  <span
                    key={d}
                    role="columnheader"
                    aria-label={formatDateNZ(d)}
                    className={`text-center text-xs tabular-nums ${d === today ? "rounded-full bg-foreground font-semibold text-background" : "text-muted-foreground"} ${isMonday ? "font-semibold" : ""}`}
                  >
                    <span aria-hidden="true" className="block">
                      {weekday}
                    </span>
                    <span aria-hidden="true">{day.getUTCDate()}</span>
                  </span>
                );
              })}
            </div>
          </div>
          <div role="rowgroup">
            {rows.map((row) => (
              <div
                key={row.id}
                role="row"
                className="grid items-center border-b border-border py-2 last:border-0"
                style={{ gridTemplateColumns: columns, gridTemplateRows: "minmax(2.25rem, auto)" }}
              >
                <span role="rowheader" className="pr-3 text-sm font-semibold" style={{ gridColumn: 1, gridRow: 1 }}>
                  <Link href={`/admin/properties/${row.id}`} className="underline-offset-4 hover:underline">
                    {row.name}
                  </Link>
                </span>
                {/* Today's column, behind the bars. */}
                {today >= start && today < end && (
                  <span
                    aria-hidden="true"
                    className="h-full w-full bg-brand/10"
                    style={{ gridColumn: daysBetween(start, today) + 2, gridRow: 1 }}
                  />
                )}
                {row.items.map((item) => {
                  const from = item.start < start ? start : item.start;
                  const to = item.end > end ? end : item.end;
                  // A stay runs from mid check-in day to mid check-out day, so turnovers sit side by side.
                  const first = daysBetween(start, from) + 2;
                  const span = Math.max(1, daysBetween(from, to));
                  return (
                    <span key={item.id} role="cell" className="min-w-0" style={{ gridColumn: `${first} / span ${span}`, gridRow: 1 }}>
                      <Link
                        href={itemHref(item)}
                        aria-label={itemLabel(row.name, item)}
                        title={itemLabel(row.name, item)}
                        className={`flex h-9 min-w-0 items-center gap-1 overflow-hidden rounded-full border-2 border-foreground px-2 text-xs font-semibold whitespace-nowrap hover:shadow-[3px_3px_0_var(--foreground)] ${item.kind === "stay" ? "bg-primary" : ""} ${item.start < start ? "rounded-l-none" : ""} ${item.end > end ? "rounded-r-none" : ""}`}
                        style={item.kind === "block" ? hatched : undefined}
                      >
                        {item.clash && <AlertTriangleIcon aria-hidden="true" className="size-3.5 shrink-0" />}
                        <span aria-hidden="true" className="truncate">
                          {item.kind === "stay" ? `${item.guest ?? "Guest"} · ${formatSource(item.source)}` : blockLabel(item.reason)}
                        </span>
                      </Link>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Phones: a list per property. */}
      <div className="grid gap-4 md:hidden">
        {rows.map((row) => (
          <section key={row.id} aria-labelledby={`tl-${row.id}`} className="rounded-(--radius-panel) bg-card p-4">
            <h3 id={`tl-${row.id}`} className="font-semibold">
              {row.name}
            </h3>
            {row.items.length === 0 ? (
              <p className="mt-1 text-sm text-muted-foreground">Nothing booked.</p>
            ) : (
              <ul className="mt-3 grid gap-2">
                {row.items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={itemHref(item)}
                      aria-label={itemLabel(row.name, item)}
                      className={`flex items-center justify-between gap-3 rounded-2xl border-2 border-foreground px-3 py-2 text-sm ${item.kind === "stay" ? "bg-primary" : ""}`}
                      style={item.kind === "block" ? hatched : undefined}
                    >
                      <span className="font-semibold">
                        {item.clash && <AlertTriangleIcon aria-hidden="true" className="mr-1 inline size-4" />}
                        {item.kind === "stay" ? `${item.guest ?? "Guest"} · ${formatSource(item.source)}` : blockLabel(item.reason)}
                      </span>
                      <span className="whitespace-nowrap tabular-nums">
                        {formatShortDateNZ(item.start)} – {formatShortDateNZ(item.end)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground" aria-label="Key">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-4 w-8 rounded-full border-2 border-foreground bg-primary" /> Stay
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-4 w-8 rounded-full border-2 border-foreground" style={hatched} />{" "}
          Blocked (owner stay, maintenance, not available)
        </li>
        <li className="flex items-center gap-2">
          <AlertTriangleIcon aria-hidden="true" className="size-4 text-foreground" /> Overlaps another stay or block
        </li>
      </ul>
    </>
  );
}
