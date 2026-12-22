import Link from "next/link";
import { AlertTriangleIcon } from "lucide-react";

import { addDays, dateRange, daysBetween } from "@/lib/bookings/calendar";
import type { TimelineRow } from "@/lib/bookings/admin-data";
import { stayBarLabel } from "@/lib/bookings/stay-label";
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
    "repeating-linear-gradient(135deg, var(--secondary) 0 6px, var(--border) 6px 8px)",
};

/**
 * Every property's stays (coloured by where they were booked) and blocks (hatched) across `days` days from `start`.
 * Wide screens get a grid with a column per day; phones get the same items as a list.
 */
export function Timeline({ rows, start, days, today }: { rows: TimelineRow[]; start: string; days: number; today: string }) {
  const dates = dateRange(start, days);
  const end = addDays(start, days);
  const sources = [...new Set(rows.flatMap((r) => r.items.flatMap((i) => (i.kind === "stay" ? [i.source] : []))))].sort();
  const columns = `minmax(10rem, 14rem) repeat(${days}, minmax(1.75rem, 1fr))`;

  return (
    <>
      {/* Wide screens: the grid. */}
      <div className="hidden overflow-x-auto rounded-(--radius-panel) bg-card px-4 pt-3 md:block">
        <div role="table" aria-label={`Bookings from ${formatDateNZ(start)} to ${formatDateNZ(addDays(end, -1))}`} className="min-w-[56rem]">
          <div role="rowgroup">
            <div role="row" className="grid items-end border-b pb-2" style={{ gridTemplateColumns: columns }}>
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
                    className={`text-center text-xs tabular-nums ${d === today ? "rounded-sm bg-attention py-0.5 font-semibold text-attention-foreground" : "text-muted-foreground"} ${isMonday ? "font-semibold" : ""}`}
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
                className="grid items-center border-b border-border last:border-0"
                style={{ gridTemplateColumns: columns, gridTemplateRows: "minmax(3.375rem, auto)" }}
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
                    className="h-full w-full bg-attention-soft"
                    style={{ gridColumn: daysBetween(start, today) + 2, gridRow: 1 }}
                  />
                )}
                {row.items.map((item) => {
                  const from = item.start < start ? start : item.start;
                  const to = item.end > end ? end : item.end;
                  // A stay runs from mid check-in day to mid check-out day, so turnovers sit side by side.
                  const first = daysBetween(start, from) + 2;
                  const span = Math.max(1, daysBetween(from, to));
                  const source = item.kind === "stay" ? item.source : undefined;
                  return (
                    <span key={item.id} role="cell" className="relative min-w-0 px-px" style={{ gridColumn: `${first} / span ${span}`, gridRow: 1 }}>
                      <Link
                        href={itemHref(item)}
                        aria-label={itemLabel(row.name, item)}
                        title={itemLabel(row.name, item)}
                        data-source={source}
                        className={`flex h-9 min-w-0 items-center gap-1 overflow-hidden rounded-sm ${span > 3 ? "px-2.5" : "px-1.5"} text-xs font-semibold whitespace-nowrap hover:underline ${item.start < start ? "rounded-l-none" : ""} ${item.end > end ? "rounded-r-none" : ""}`}
                        style={item.kind === "block" ? hatched : undefined}
                      >
                        {item.clash && <AlertTriangleIcon aria-hidden="true" className="size-3.5 shrink-0" />}
                        <span aria-hidden="true" className="truncate">
                          {item.kind === "stay" ? stayBarLabel(item.guest, item.source, span) : blockLabel(item.reason)}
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
                      data-source={item.kind === "stay" ? item.source : undefined}
                      className="flex min-h-11 items-center justify-between gap-3 rounded-md px-3 py-2 text-sm"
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
        {sources.map((s) => (
          <li key={s} className="flex items-center gap-2">
            <span aria-hidden="true" data-source={s} className="inline-block h-3.5 w-7 rounded-sm" /> {formatSource(s)}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-3.5 w-7 rounded-sm" style={hatched} />{" "}
          Blocked (owner stay, maintenance, not available)
        </li>
        <li className="flex items-center gap-2">
          <AlertTriangleIcon aria-hidden="true" className="size-4 text-foreground" /> Overlaps another stay or block
        </li>
      </ul>
    </>
  );
}
