import { cn } from "@/lib/utils";
import type { Tone } from "@/content/site";

/**
 * Flat image block used until real property photos exist.
 * A very soft tint per region keeps the layout readable without fake photos.
 */
const tones: Record<Tone, string> = {
  lake: "bg-[#e6ecee]",
  sand: "bg-[#efebe4]",
  vine: "bg-[#e8ebe2]",
  surf: "bg-[#e3eceb]",
  alpine: "bg-[#e9eaed]",
};

export function PhotoPlaceholder({
  tone,
  caption,
  className,
}: {
  tone: Tone;
  caption: string;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={caption.replace(/^Photo:\s*/, "Placeholder photo: ")}
      className={cn("relative overflow-hidden rounded-2xl", tones[tone], className)}
    >
      <span className="absolute bottom-4 left-4 text-xs text-muted-foreground">
        {caption.replace(/^Photo:\s*/, "")}
      </span>
    </div>
  );
}
