const styles = {
  draft: "border-foreground bg-secondary",
  issued: "border-brand bg-brand text-white",
  void: "border-foreground bg-background line-through",
} as const;

/** Draft, Issued or Void (owners see void as "Replaced"). */
export function StatusBadge({ status, owner = false }: { status: keyof typeof styles; owner?: boolean }) {
  const label = status === "draft" ? "Draft" : status === "issued" ? "Issued" : owner ? "Replaced" : "Void";
  return <span data-slot="status-badge" className={`inline-block rounded-full border-2 px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>{label}</span>;
}
