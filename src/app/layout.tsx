import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono, Instrument_Serif } from "next/font/google";

import { site } from "@/content/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Serif headings for design option B ("Editorial"). Remove if that option isn't chosen.
const instrumentSerif = Instrument_Serif({
  variable: "--font-serif",
  weight: "400",
  subsets: ["latin", "latin-ext"],
});

// Headings and body text for design option D ("Funky"). Remove if that option isn't chosen.
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "latin-ext"],
});

// PREVIEW ONLY: applies the saved design option before the page paints (no flash).
// `?design=a|b|c|d` in the URL picks an option and remembers it.
const themeScript = `(() => {
  try {
    const map = { a: "minimal", b: "editorial", c: "coastal", d: "funky" };
    const q = new URLSearchParams(location.search).get("design");
    if (q && map[q]) localStorage.setItem("pk-design", map[q]);
    const t = localStorage.getItem("pk-design");
    if (t && t !== "minimal") document.documentElement.dataset.theme = t;
  } catch {}
})();`;

export const metadata: Metadata = {
  title: {
    default: `${site.name} | ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  // Preview build: keep it out of search engines until launch.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0f5c5a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: browser extensions (e.g. ColorZilla, Google Analytics
    // Opt-out) add attributes to <html> and <body> before React loads. This ignores
    // attribute differences on these two tags only; the rest of the page is still checked.
    <html
      lang="en-NZ"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} ${bricolage.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
