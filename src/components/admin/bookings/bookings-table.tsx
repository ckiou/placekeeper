"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";

import { SourceLabel } from "@/components/admin/bookings/source-label";
import { checkboxClass, selectClass } from "@/components/admin/form-field";
import { Pill } from "@/components/admin/pill";
import { SortableTable } from "@/components/admin/sortable-table";
import { Label } from "@/components/ui/label";
import type { BookingListRow } from "@/lib/bookings/admin-data";
import { formatDateNZ, formatSource } from "@/lib/format";

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
});

type Row = BookingListRow & { needsAmounts: boolean };

const column = createColumnHelper<typeof features, Row>();

const columns = column.columns([
  column.accessor("checkIn", {
    header: "Check-in",
    sortFn: "alphanumeric",
    cell: (info) => (
      <Link
        href={`/admin/bookings/${info.row.original.id}`}
        className="font-semibold whitespace-nowrap underline-offset-4 hover:underline"
      >
        {formatDateNZ(info.getValue())}
      </Link>
    ),
  }),
  column.accessor("property", { header: "Property", sortFn: "alphanumeric" }),
  column.accessor("guest", { header: "Guest", sortFn: "alphanumeric", cell: (info) => info.getValue() || "–" }),
  column.accessor("nights", { header: "Nights", sortFn: "alphanumeric", cell: (info) => <span className="tabular-nums">{info.getValue()}</span> }),
  column.accessor("source", { header: "Booked on", sortFn: "alphanumeric", cell: (info) => <SourceLabel source={info.getValue()} /> }),
  column.accessor("status", {
    header: "Status",
    sortFn: "alphanumeric",
    cell: (info) => (info.getValue() === "cancelled" ? <span className="font-semibold">Cancelled</span> : "Confirmed"),
  }),
  column.accessor("amountsEntered", {
    header: "Amounts",
    sortFn: "alphanumeric",
    cell: (info) =>
      info.getValue() ? (
        "Entered"
      ) : !info.row.original.needsAmounts ? (
        <span className="text-muted-foreground">After check-in</span>
      ) : (
        <Pill tone="attention">Amounts needed</Pill>
      ),
  }),
]);

type When = "upcoming" | "past" | "all";

/** Every booking, with filters for property, channel, upcoming or past, and missing amounts. */
export function BookingsTable({
  rows: input,
  today,
  initialNeedsAmounts = false,
}: {
  rows: BookingListRow[];
  today: string;
  initialNeedsAmounts?: boolean;
}) {
  // Amounts are due once a stay has started (the payout report is out by then).
  const rows = useMemo<Row[]>(
    () => input.map((r) => ({ ...r, needsAmounts: !r.amountsEntered && r.status === "confirmed" && r.checkIn <= today })),
    [input, today],
  );
  const [property, setProperty] = useState("");
  const [source, setSource] = useState("");
  const [when, setWhen] = useState<When>(initialNeedsAmounts ? "all" : "upcoming");
  const [needsAmounts, setNeedsAmounts] = useState(initialNeedsAmounts);
  const [showCancelled, setShowCancelled] = useState(false);

  const properties = useMemo(
    () => [...new Map(rows.map((r) => [r.propertyId, r.property])).entries()].sort((a, b) => a[1].localeCompare(b[1])),
    [rows],
  );
  const sources = useMemo(() => [...new Set(rows.map((r) => r.source))].sort(), [rows]);

  const data = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!property || r.propertyId === property) &&
          (!source || r.source === source) &&
          (when === "all" || (when === "upcoming" ? r.checkOut > today : r.checkOut <= today)) &&
          (!needsAmounts || r.needsAmounts) &&
          (showCancelled || r.status === "confirmed"),
      ),
    [rows, property, source, when, needsAmounts, showCancelled, today],
  );

  const table = useTable({
    features,
    columns,
    data,
    initialState: { sorting: [{ id: "checkIn", desc: false }] },
  });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="grid w-full max-w-56 gap-2">
          <Label htmlFor="filter-property">Property</Label>
          <select id="filter-property" className={selectClass} value={property} onChange={(e) => setProperty(e.target.value)}>
            <option value="">All properties</option>
            {properties.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid w-full max-w-44 gap-2">
          <Label htmlFor="filter-source">Booked on</Label>
          <select id="filter-source" className={selectClass} value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">All channels</option>
            {sources.map((s) => (
              <option key={s} value={s}>
                {formatSource(s)}
              </option>
            ))}
          </select>
        </div>
        <div className="grid w-full max-w-40 gap-2">
          <Label htmlFor="filter-when">When</Label>
          <select id="filter-when" className={selectClass} value={when} onChange={(e) => setWhen(e.target.value as When)}>
            <option value="upcoming">Upcoming and current</option>
            <option value="past">Past</option>
            <option value="all">All dates</option>
          </select>
        </div>
        <div className="flex h-11 items-center gap-2.5">
          <input
            id="filter-amounts"
            type="checkbox"
            className={checkboxClass}
            checked={needsAmounts}
            onChange={(e) => setNeedsAmounts(e.target.checked)}
          />
          <Label htmlFor="filter-amounts">Amounts needed only</Label>
        </div>
        <div className="flex h-11 items-center gap-2.5">
          <input
            id="filter-cancelled"
            type="checkbox"
            className={checkboxClass}
            checked={showCancelled}
            onChange={(e) => setShowCancelled(e.target.checked)}
          />
          <Label htmlFor="filter-cancelled">Show cancelled</Label>
        </div>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {data.length} booking{data.length === 1 ? "" : "s"}
      </p>
      <div className="overflow-x-auto rounded-(--radius-panel) bg-card">
        <SortableTable table={table} caption="Bookings. Select a column heading to sort." />
        {data.length === 0 && (
          <p className="p-6 text-muted-foreground">{rows.length === 0 ? "No bookings yet." : "No bookings match."}</p>
        )}
      </div>
    </div>
  );
}
