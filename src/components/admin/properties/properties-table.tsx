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

import { checkboxClass } from "@/components/admin/form-field";
import { SortableTable } from "@/components/admin/sortable-table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type PropertyRow = {
  id: string;
  name: string;
  location: string;
  owners: string;
  onWebsite: boolean;
  featured: boolean;
  archived: boolean;
};

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
});

const column = createColumnHelper<typeof features, PropertyRow>();

const columns = column.columns([
  column.accessor("name", {
    header: "Property",
    sortFn: "alphanumeric",
    cell: (info) => (
      <Link href={`/admin/properties/${info.row.original.id}`} className="font-semibold underline-offset-4 hover:underline">
        {info.getValue()}
      </Link>
    ),
  }),
  column.accessor("location", { header: "Location", sortFn: "alphanumeric" }),
  column.accessor("owners", {
    header: "Owners",
    sortFn: "alphanumeric",
    cell: (info) => info.getValue() || <span className="font-semibold">No owner yet</span>,
  }),
  column.accessor("onWebsite", {
    header: "On website",
    sortFn: "alphanumeric",
    cell: (info) => {
      const r = info.row.original;
      if (r.archived) return <span className="font-semibold">Archived</span>;
      return r.onWebsite ? (r.featured ? "Yes, featured" : "Yes") : "No";
    },
  }),
]);

/** Every property, with a search box and an archived switch. */
export function PropertiesTable({ rows }: { rows: PropertyRow[] }) {
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) => (showArchived || !r.archived) && (!q || `${r.name} ${r.location} ${r.owners}`.toLowerCase().includes(q)),
    );
  }, [rows, query, showArchived]);
  const archivedCount = rows.filter((r) => r.archived).length;

  const table = useTable({ features, columns, data, initialState: { sorting: [{ id: "name", desc: false }] } });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="grid w-full max-w-xs gap-2">
          <Label htmlFor="property-search">Search</Label>
          <Input
            id="property-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, place or owner"
          />
        </div>
        {archivedCount > 0 && (
          <div className="flex h-11 items-center gap-2.5">
            <input
              id="show-archived"
              type="checkbox"
              className={checkboxClass}
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
            />
            <Label htmlFor="show-archived">Show archived ({archivedCount})</Label>
          </div>
        )}
      </div>
      <div className="overflow-x-auto rounded-(--radius-panel) bg-card">
        <SortableTable table={table} caption="Properties. Select a column heading to sort." />
        {data.length === 0 && (
          <p className="p-6 text-muted-foreground">
            {rows.length === 0 ? "No properties yet. Add your first one." : "No properties match."}
          </p>
        )}
      </div>
    </div>
  );
}
