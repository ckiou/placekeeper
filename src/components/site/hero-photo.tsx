import { heroSamplePhoto } from "@/content/sample-photos";

/**
 * Arch-shaped photo for the home hero: a labelled sample until there is a real one.
 * The sticker and label are decorations, hidden from screen readers.
 */
export function HeroPhoto() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:mx-0">
      <div
        className="aspect-[4/5] overflow-hidden border-2 border-foreground bg-[#ffe3d3]"
        // Semicircle top (50% of the width, 40% of the 4:5 height), rounded bottom corners.
        style={{
          borderRadius: "50% 50% var(--radius-panel) var(--radius-panel) / 40% 40% var(--radius-panel) var(--radius-panel)",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- already resized */}
        <img
          src={heroSamplePhoto.url}
          alt={heroSamplePhoto.alt}
          fetchPriority="high"
          className="block size-full object-cover object-[72%_50%]"
        />
      </div>

      {/* Spinning round sticker (decorative). */}
      <div aria-hidden="true" className="pk-sticker">
        <svg viewBox="0 0 120 120" className="pk-sticker-ring">
          <defs>
            <path id="pk-sticker-path" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
          </defs>
          <text fill="#FBF7F0" fontSize="10.5" fontWeight="700">
            <textPath href="#pk-sticker-path" textLength="270" lengthAdjust="spacing">
              FREE APPRAISAL ✦ LOCAL TEAM ✦ NO LOCK-IN ✦
            </textPath>
          </text>
        </svg>
        <svg viewBox="0 0 24 24" width="30" height="30">
          <path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="#FF5B3A" />
        </svg>
      </div>

      <p
        aria-hidden="true"
        className="pk-pop absolute -right-2 bottom-7 rotate-3 rounded-xl border-2 border-foreground bg-white px-4 py-2.5 text-sm font-bold text-[#121212]"
      >
        Sample photo ✦
      </p>
    </div>
  );
}
