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

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type GuideRow = {
  id: string;
  title: string;
  slug: string;
  region: string | null;
  /** draft, published, or scheduled (published with a future date). */
  state: "draft" | "published" | "scheduled";
  /** ISO timestamp: the publish date, or when it was last edited for drafts. */
  date: string;
  /** The date as DD/MM/YYYY, formatted on the server. */
  dateLabel: string;
};

const stateLabel: Record<GuideRow["state"], string> = {
  draft: "Draft",
  published: "Published",
  scheduled: "Scheduled",
};

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, datetime: sortFn_datetime },
});

const column = createColumnHelper<typeof features, GuideRow>();

const columns = column.columns([
  column.accessor("title", {
    header: "Title",
    sortFn: "alphanumeric",
    cell: (info) => (
      <Link
        href={`/admin/website/guides/${info.row.original.id}`}
        className="font-semibold underline-offset-4 hover:underline"
      >
        {info.getValue()}
      </Link>
    ),
  }),
  column.accessor("region", {
    header: "Region",
    sortFn: "alphanumeric",
    cell: (info) => info.getValue() ?? "All regions",
  }),
  column.accessor("state", {
    header: "Status",
    sortFn: "alphanumeric",
    cell: (info) => (
      <span
        className={
          info.getValue() === "published"
            ? "inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold"
            : "inline-flex rounded-full border border-foreground px-2.5 py-0.5 text-xs font-semibold"
        }
      >
        {stateLabel[info.getValue()]}
      </span>
    ),
  }),
  column.accessor("date", {
    header: "Date",
    sortFn: "datetime",
    sortDescFirst: true,
    cell: (info) => <span className="tabular-nums">{info.row.original.dateLabel}</span>,
  }),
]);

/** All guides with sorting and a title search. */
export function GuidesTable({ rows }: { rows: GuideRow[] }) {
  const [query, setQuery] = useState("");
  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? rows.filter((r) => r.title.toLowerCase().includes(q)) : rows;
  }, [rows, query]);

  const table = useTable({
    features,
    columns,
    data,
    initialState: { sorting: [{ id: "date", desc: true }] },
  });

  return (
    <div className="grid gap-4">
      <div className="grid max-w-sm gap-2">
        <Label htmlFor="guide-search">Search by title</Label>
        <Input id="guide-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="overflow-x-auto rounded-(--radius-panel) bg-card">
        <table className="w-full min-w-[560px] text-left text-sm">
          <caption className="sr-only">Guides. Select a column heading to sort.</caption>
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
            {rows.length === 0 ? "No guides yet. Write the first one." : "No guides match that search."}
          </p>
        )}
      </div>
    </div>
  );
}
