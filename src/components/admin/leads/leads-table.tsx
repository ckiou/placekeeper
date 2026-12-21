"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import {
  createColumnHelper,
  createSortedRowModel,
  flexRender,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_datetime,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";

import { Label } from "@/components/ui/label";
import { type LeadStatus, leadStatusLabels, leadStatuses } from "@/lib/validation/leads";

export type LeadRow = {
  id: string;
  name: string;
  region: string | null;
  bedrooms: string | null;
  status: LeadStatus;
  emailed: boolean;
  /** ISO timestamp the request arrived. */
  receivedAt: string;
  /** The same, as "21/12/2026, 9:05 am", formatted on the server. */
  receivedLabel: string;
};

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span
      className={
        status === "new"
          ? "inline-flex rounded-full border-2 border-foreground bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground"
          : "inline-flex rounded-full border border-foreground px-2.5 py-0.5 text-xs font-semibold"
      }
    >
      {leadStatusLabels[status]}
    </span>
  );
}

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, datetime: sortFn_datetime },
});

const column = createColumnHelper<typeof features, LeadRow>();

const columns = column.columns([
  column.accessor("receivedAt", {
    header: "Received",
    sortFn: "datetime",
    sortDescFirst: true,
    cell: (info) => <span className="whitespace-nowrap tabular-nums">{info.row.original.receivedLabel}</span>,
  }),
  column.accessor("name", {
    header: "Name",
    sortFn: "alphanumeric",
    cell: (info) => (
      <Link href={`/admin/leads/${info.row.original.id}`} className="font-semibold underline-offset-4 hover:underline">
        {info.getValue()}
      </Link>
    ),
  }),
  column.accessor("region", { header: "Region", sortFn: "alphanumeric", cell: (info) => info.getValue() ?? "–" }),
  column.accessor("bedrooms", { header: "Bedrooms", sortFn: "alphanumeric", cell: (info) => info.getValue() ?? "–" }),
  column.accessor("status", {
    header: "Status",
    sortFn: "alphanumeric",
    cell: (info) => <LeadStatusBadge status={info.getValue()} />,
  }),
  column.accessor("emailed", {
    header: "Emailed",
    sortFn: "alphanumeric",
    cell: (info) => (info.getValue() ? "Yes" : <span className="font-semibold">Not emailed</span>),
  }),
]);

/** All leads, newest first, with sorting and a status filter. */
export function LeadsTable({ rows }: { rows: LeadRow[] }) {
  const [status, setStatus] = useState<LeadStatus | "all">("all");
  const data = useMemo(() => (status === "all" ? rows : rows.filter((r) => r.status === status)), [rows, status]);

  const table = useTable({
    features,
    columns,
    data,
    initialState: { sorting: [{ id: "receivedAt", desc: true }] },
  });

  return (
    <div className="grid gap-4">
      <div className="grid max-w-xs gap-2">
        <Label htmlFor="lead-status-filter">Show</Label>
        <select
          id="lead-status-filter"
          value={status}
          onChange={(e) => setStatus(e.target.value as LeadStatus | "all")}
          className="h-11 w-full rounded-lg border border-input bg-transparent px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm"
        >
          <option value="all">All leads ({rows.length})</option>
          {leadStatuses.map((s) => (
            <option key={s} value={s}>
              {leadStatusLabels[s]} ({rows.filter((r) => r.status === s).length})
            </option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto rounded-(--radius-panel) bg-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">Appraisal requests from the website. Select a column heading to sort.</caption>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id} className="border-b-2 border-foreground">
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"}
                      className="px-4 py-3 font-semibold"
                    >
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 rounded-sm"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sorted === "asc" ? (
                          <ArrowUpIcon aria-hidden="true" className="size-4" />
                        ) : sorted === "desc" ? (
                          <ArrowDownIcon aria-hidden="true" className="size-4" />
                        ) : (
                          <ArrowUpDownIcon aria-hidden="true" className="size-4 text-muted-foreground" />
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-b last:border-b-0">
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && (
          <p className="p-6 text-muted-foreground">
            {rows.length === 0
              ? "No appraisal requests yet. They appear here as soon as someone sends the form."
              : "No leads with that status."}
          </p>
        )}
      </div>
    </div>
  );
}
