import { cn } from "@/lib/utils";
import type { Tone } from "@/content/site";

/**
 * Flat image block used until real property photos exist.
 * A very soft tint per region keeps the layout readable without fake photos.
 */
const tones: Record<Tone, string> = {
  lake: "bg-(--tone-lake)",
  sand: "bg-(--tone-sand)",
  vine: "bg-(--tone-vine)",
  surf: "bg-(--tone-surf)",
  alpine: "bg-(--tone-alpine)",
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
      data-slot="photo"
      aria-label={caption.replace(/^Photo:\s*/, "Placeholder photo: ")}
      className={cn("relative overflow-hidden rounded-(--radius-photo)", tones[tone], className)}
    >
      <span data-slot="photo-caption" className="absolute bottom-4 left-4 text-xs text-muted-foreground">
        {caption.replace(/^Photo:\s*/, "")}
      </span>
    </div>
  );
}
