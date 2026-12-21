import { buildLabel } from "@/lib/build-info";

/** A small, quiet line of build details. */
export function BuildInfo({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[11px] tabular-nums text-muted-foreground ${className}`} title="Version · build · build date">
      <span className="sr-only">Site version </span>
      {buildLabel()}
    </p>
  );
}
