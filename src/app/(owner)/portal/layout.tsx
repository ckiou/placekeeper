import type { Metadata } from "next";
import Link from "next/link";

import { OwnerTabBar, OwnerTopNav } from "@/components/owner/owner-nav";
import { Wordmark } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: { default: "Owner portal", template: "%s | PlaceKeeper owner portal" },
  robots: { index: false, follow: false },
};

export default function OwnerLayout({ children }: LayoutProps<"/portal">) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-(--radius-button) bg-primary px-4 py-2 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <header data-site-header className="sticky top-0 z-30 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/portal" className="rounded-sm" aria-label="PlaceKeeper owner portal home">
            <Wordmark />
          </Link>
          <OwnerTopNav />
        </div>
      </header>
      {/* Bottom padding keeps content clear of the phone tab bar. */}
      <main id="main" className="flex-1 px-5 pt-8 pb-28 sm:px-8 sm:pb-16">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
      <OwnerTabBar />
    </>
  );
}
