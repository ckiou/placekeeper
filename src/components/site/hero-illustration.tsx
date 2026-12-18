/**
 * Arch-shaped illustration for the home hero. Stands in for a real photo.
 * The sticker and label are decorations, hidden from screen readers.
 */
export function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:mx-0">
      <div
        className="aspect-[4/5] overflow-hidden border-2 border-foreground bg-[#ffe3d3]"
        // Semicircle top (50% of the width, 40% of the 4:5 height), rounded bottom corners.
        style={{
          borderRadius: "50% 50% var(--radius-panel) var(--radius-panel) / 40% 40% var(--radius-panel) var(--radius-panel)",
        }}
      >
        <svg
          role="img"
          aria-label="Illustration: a bach by the lake at sunset"
          viewBox="0 0 400 500"
          preserveAspectRatio="xMidYMid slice"
          className="block size-full"
        >
          <circle cx="250" cy="190" r="70" fill="#FF5B3A" />
          <path d="M0 300 C 70 230 130 250 190 280 S 320 220 400 260 L400 500 L0 500 Z" fill="#8FB59B" />
          <path d="M0 340 C 90 300 160 330 230 320 S 340 290 400 310 L400 500 L0 500 Z" fill="#1E4D3B" />
          <rect x="0" y="372" width="400" height="128" fill="#9CCAD8" />
          <path
            d="M30 400 h80 M150 420 h120 M60 450 h70 M260 455 h90"
            stroke="#FBF7F0"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M70 372 V 322 L 110 290 L 150 322 V 372 Z"
            fill="#FBF7F0"
            stroke="#121212"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <rect x="98" y="336" width="24" height="36" fill="#121212" />
          <path
            d="M60 324 L 110 284 L 160 324"
            fill="none"
            stroke="#121212"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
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
        Your photos go here ✦
      </p>
    </div>
  );
}
