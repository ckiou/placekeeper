"use client";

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

export type UserRow = {
  id: string;
  name: string;
  email: string;
  /** "Active", "Invited 22/12/2026", "Not invited" or "Access off since 22/12/2026". */
  status: string;
  /** Formatted date and time, or "". */
  lastLogin: string;
  isYou: boolean;
};

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
});

const column = createColumnHelper<typeof features, UserRow>();

const columns = column.columns([
  column.accessor("name", {
    header: "Name",
    sortFn: "alphanumeric",
    cell: (info) => (
      <>
        <Link href={`/admin/users/${info.row.original.id}`} className="font-semibold underline-offset-4 hover:underline">
          {info.getValue()}
        </Link>
        {info.row.original.isYou && <span className="text-muted-foreground"> (you)</span>}
      </>
    ),
  }),
  column.accessor("email", { header: "Email", sortFn: "alphanumeric", cell: (info) => <span className="break-all">{info.getValue()}</span> }),
  column.accessor("status", { header: "Access", sortFn: "alphanumeric" }),
  column.accessor("lastLogin", {
    header: "Last logged in",
    enableSorting: false,
    cell: (info) => info.getValue() || <span className="text-muted-foreground">Never</span>,
  }),
]);

export function UsersTable({ rows }: { rows: UserRow[] }) {
  const table = useTable({ features, columns, data: rows, initialState: { sorting: [{ id: "name", desc: false }] } });
  return (
    <div className="overflow-x-auto rounded-(--radius-panel) bg-card">
      <SortableTable table={table} caption="Users. Select a column heading to sort." minWidth={640} />
    </div>
  );
}
