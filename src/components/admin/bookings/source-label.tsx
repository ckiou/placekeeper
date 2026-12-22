import { formatSource } from "@/lib/format";

/** Where a stay was booked: its calendar colour (globals.css, data-source) and name. */
export function SourceLabel({ source }: { source: string }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden="true" data-source={source} className="size-2.5 shrink-0 rounded-[3px]" />
      {formatSource(source)}
    </span>
  );
}
