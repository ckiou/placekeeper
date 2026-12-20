import { ConstructionIcon } from "lucide-react";

/** A clearly labelled placeholder for a portal page that arrives in a later milestone. */
export function ComingSoon({
  title,
  milestone,
  children,
}: {
  title: string;
  milestone: number;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <div className="mt-6 max-w-xl rounded-(--radius-panel) bg-card p-6">
        <p className="flex items-center gap-2 font-semibold">
          <ConstructionIcon aria-hidden="true" className="size-5" />
          Arrives in Milestone {milestone}
        </p>
        <div className="mt-2 text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}

export function PageTitle({ children, description }: { children: React.ReactNode; description?: React.ReactNode }) {
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{children}</h1>
      {description && <p className="mt-2 text-muted-foreground">{description}</p>}
    </div>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-(--radius-panel) bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function PanelSkeleton({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="animate-pulse rounded-(--radius-panel) bg-secondary p-6 text-muted-foreground">
      {label}
    </div>
  );
}
