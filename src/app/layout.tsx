import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";

import { site } from "@/content/site";
import "./globals.css";

// Bricolage Grotesque: the one typeface for headings and body text.
// latin-ext covers macrons (Taupō, Māori place names).
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "latin-ext"],
});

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
  themeColor: "#fbf7f0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: browser extensions (e.g. ColorZilla, Google Analytics
    // Opt-out) add attributes to <html> and <body> before React loads. This ignores
    // attribute differences on these two tags only; the rest of the page is still checked.
    <html
      lang="en-NZ"
      className={`${bricolage.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
