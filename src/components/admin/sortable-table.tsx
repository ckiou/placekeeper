"use client";

import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { flexRender } from "@tanstack/react-table";

/**
 * The table markup shared by the admin lists (TanStack Table). Pass the table instance;
 * sorting buttons announce their state with aria-sort.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- works for any TanStack table instance
export function SortableTable({ table, caption, minWidth = 640 }: { table: any; caption: string; minWidth?: number }) {
  return (
    <table className="w-full text-left text-sm" style={{ minWidth }}>
      <caption className="sr-only">{caption}</caption>
      <thead>
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        {table.getHeaderGroups().map((group: any) => (
          <tr key={group.id} className="border-b-2 border-foreground">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {group.headers.map((header: any) => {
              const sorted = header.column.getIsSorted();
              const canSort = header.column.getCanSort();
              return (
                <th
                  key={header.id}
                  scope="col"
                  aria-sort={canSort ? (sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none") : undefined}
                  className="px-4 py-3 font-semibold"
                >
                  {canSort ? (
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
                  ) : (
                    flexRender(header.column.columnDef.header, header.getContext())
                  )}
                </th>
              );
            })}
          </tr>
        ))}
      </thead>
      <tbody>
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        {table.getRowModel().rows.map((row: any) => (
          <tr key={row.id} className="border-b last:border-b-0">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {row.getAllCells().map((cell: any) => (
              <td key={cell.id} className="px-4 py-3">
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
