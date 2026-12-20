import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminMobileBar, AdminSidebarNav } from "@/components/admin/admin-nav";
import { SignOutButton } from "@/components/portal/sign-out-button";
import { Wordmark } from "@/components/site/site-header";
import { getCurrentUser } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | PlaceKeeper admin" },
  robots: { index: false, follow: false },
};

/** Signed-in name and log out. Reads the session, so it streams in behind <Suspense>. */
async function Account() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="grid gap-3">
      <p className="text-sm">
        <span className="block font-semibold">{user.fullName ?? "Admin"}</span>
        <span className="block truncate text-muted-foreground">{user.email}</span>
      </p>
      <SignOutButton />
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  const account = (
    <Suspense fallback={<div className="h-20" />}>
      <Account />
    </Suspense>
  );

  return (
    <div className="flex min-h-full flex-1 flex-col lg:flex-row">
      <a
        href="#main"
        className="sr-only z-50 rounded-(--radius-button) bg-primary px-4 py-2 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <AdminMobileBar account={account} />
      <aside className="hidden w-64 shrink-0 flex-col gap-8 border-r-2 border-foreground bg-secondary p-5 lg:flex">
        <Link href="/admin" className="rounded-sm" aria-label="PlaceKeeper admin dashboard">
          <Wordmark />
        </Link>
        <AdminSidebarNav />
        <div className="mt-auto">{account}</div>
      </aside>
      <main id="main" className="flex-1 px-5 py-8 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
