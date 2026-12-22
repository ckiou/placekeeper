import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { defaultOgImage } from "@/lib/seo";

/**
 * The picture shown when a page is shared (Facebook, LinkedIn, messages, Slack).
 * Drawn in the option D style. Guides with a cover photo use the photo instead.
 */

export const alt = defaultOgImage.alt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ink = "#121212";
const paper = "#FBF7F0";
const coral = "#FF5B3A";
const kawakawa = "#1E4D3B";
const sand = "#F1E8DA";
const muted = "#5A534B";

export default async function OpengraphImage() {
  const font = await readFile(join(process.cwd(), "src/app/fonts/bricolage-grotesque-600.ttf"));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: paper,
          padding: 40,
          fontFamily: "Bricolage",
          color: ink,
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            border: `4px solid ${ink}`,
            borderRadius: 40,
            background: "#ffffff",
            boxShadow: `12px 12px 0 ${ink}`,
            overflow: "hidden",
          }}
        >
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 64px" }}>
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                border: `3px solid ${ink}`,
                borderRadius: 999,
                background: sand,
                padding: "8px 22px",
                fontSize: 28,
              }}
            >
              Holiday-home management
            </div>
            <div style={{ display: "flex", flexDirection: "column", marginTop: 36 }}>
              <div style={{ fontSize: 112, lineHeight: 1, letterSpacing: -4 }}>PlaceKeeper</div>
              <svg width="560" height="34" viewBox="0 0 560 34" style={{ marginTop: 6 }}>
                <path
                  d="M4 20 C 50 4, 90 4, 130 18 S 210 32, 250 18 S 330 4, 370 18 S 450 32, 490 18 S 540 8, 556 14"
                  fill="none"
                  stroke={coral}
                  strokeWidth="12"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div style={{ marginTop: 40, fontSize: 34, color: muted }}>Holiday homes in Auckland and Taupō</div>
          </div>

          {/* Sun and hills */}
          <div
            style={{
              width: 360,
              display: "flex",
              position: "relative",
              background: sand,
              borderLeft: `4px solid ${ink}`,
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 120,
                left: 110,
                width: 150,
                height: 150,
                borderRadius: 999,
                background: coral,
                border: `4px solid ${ink}`,
              }}
            />
            <svg width="360" height="550" viewBox="0 0 360 550" style={{ position: "absolute", bottom: 0, left: 0 }}>
              <path d="M-10 420 C 80 330, 170 330, 240 390 S 340 430, 380 380 L 380 560 L -10 560 Z" fill={kawakawa} stroke={ink} strokeWidth="4" />
              <path d="M-10 480 C 90 420, 200 440, 380 470 L 380 560 L -10 560 Z" fill={paper} stroke={ink} strokeWidth="4" />
            </svg>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Bricolage", data: font, style: "normal", weight: 600 }] },
  );
}
