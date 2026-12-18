import { cn } from "@/lib/utils";
import type { Tone } from "@/content/site";

/**
 * Neutral image block used until real property photos exist.
 * Tones loosely match each region so the layout reads like the real thing.
 */
const tones: Record<Tone, { sky: string; far: string; near: string }> = {
  lake: { sky: "from-[#dcebf0] to-[#a9cbd6]", far: "#7fa6b4", near: "#4f7a89" },
  sand: { sky: "from-[#f6eddc] to-[#e6d2ad]", far: "#cdb48a", near: "#a88d62" },
  vine: { sky: "from-[#e8eddc] to-[#c3d0a6]", far: "#9cae7b", near: "#6f8551" },
  surf: { sky: "from-[#e0f2f3] to-[#a7d5d8]", far: "#79b4b9", near: "#3f8a91" },
  alpine: { sky: "from-[#eef1f5] to-[#c4ceda]", far: "#9aa8b8", near: "#66778b" },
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
  const t = tones[tone];
  return (
    <div
      role="img"
      aria-label={caption.replace(/^Photo:\s*/, "Placeholder photo: ")}
      className={cn(
        "relative overflow-hidden bg-gradient-to-b",
        t.sky,
        className,
      )}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-3/5 w-full"
        viewBox="0 0 400 120"
        preserveAspectRatio="none"
      >
        <path
          d="M0 70 C 60 30, 110 40, 160 60 S 260 20, 320 45 S 380 60, 400 50 L400 120 L0 120 Z"
          fill={t.far}
          opacity="0.55"
        />
        <path
          d="M0 95 C 80 70, 140 90, 210 82 S 330 70, 400 88 L400 120 L0 120 Z"
          fill={t.near}
          opacity="0.75"
        />
      </svg>
      <span className="absolute bottom-3 left-3 rounded-md bg-white/90 px-2 py-1 text-xs font-medium text-ink">
        {caption}
      </span>
    </div>
  );
}
