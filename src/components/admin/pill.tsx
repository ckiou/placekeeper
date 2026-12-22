import { cn } from "@/lib/utils";

const tones = {
  /** Something the admin has to act on. */
  attention: "border-attention bg-attention text-attention-foreground",
  neutral: "border-border bg-secondary text-foreground",
  outline: "border-input text-foreground",
} as const;

/** A small status label. Keep "attention" (coral) for things that need the admin. */
export function Pill({ tone = "neutral", className, children }: { tone?: keyof typeof tones; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}
