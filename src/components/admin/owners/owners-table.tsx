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

import { SortableTable } from "@/components/admin/sortable-table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type OwnerRow = {
  id: string;
  name: string;
  email: string;
  properties: string;
  /** "Active", "Invited 22/12/2026" or "Not invited". */
  status: string;
  gstRegistered: boolean;
};

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
});

const column = createColumnHelper<typeof features, OwnerRow>();

const columns = column.columns([
  column.accessor("name", {
    header: "Owner",
    sortFn: "alphanumeric",
    cell: (info) => (
      <Link href={`/admin/owners/${info.row.original.id}`} className="font-semibold underline-offset-4 hover:underline">
        {info.getValue()}
      </Link>
    ),
  }),
  column.accessor("email", { header: "Email", sortFn: "alphanumeric", cell: (info) => <span className="break-all">{info.getValue()}</span> }),
  column.accessor("properties", {
    header: "Properties",
    sortFn: "alphanumeric",
    cell: (info) => info.getValue() || <span className="text-muted-foreground">None yet</span>,
  }),
  column.accessor("status", {
    header: "Portal",
    sortFn: "alphanumeric",
    cell: (info) => (
      <span className={info.getValue() === "Not invited" ? "font-semibold" : undefined}>{info.getValue()}</span>
    ),
  }),
  column.accessor("gstRegistered", {
    header: "GST registered",
    sortFn: "alphanumeric",
    cell: (info) => (info.getValue() ? "Yes" : "No"),
  }),
]);

export function OwnersTable({ rows }: { rows: OwnerRow[] }) {
  const [query, setQuery] = useState("");
  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? rows.filter((r) => `${r.name} ${r.email} ${r.properties}`.toLowerCase().includes(q)) : rows;
  }, [rows, query]);
  const table = useTable({ features, columns, data, initialState: { sorting: [{ id: "name", desc: false }] } });

  return (
    <div className="grid gap-4">
      <div className="grid max-w-xs gap-2">
        <Label htmlFor="owner-search">Search</Label>
        <Input id="owner-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email or property" />
      </div>
      <div className="overflow-x-auto rounded-(--radius-panel) bg-card">
        <SortableTable table={table} caption="Owners. Select a column heading to sort." minWidth={720} />
        {data.length === 0 && (
          <p className="p-6 text-muted-foreground">{rows.length === 0 ? "No owners yet. Add your first one." : "No owners match."}</p>
        )}
      </div>
    </div>
  );
}
