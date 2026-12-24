import { ExternalLinkIcon } from "lucide-react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminMobileBar, AdminSidebarNav } from "@/components/admin/admin-nav";
import { SignOutButton } from "@/components/portal/sign-out-button";
import { BuildInfo } from "@/components/site/build-info";
import { Wordmark } from "@/components/site/site-header";
import { getCurrentUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | PlaceKeeper admin" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#1e4d3b",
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

/** The number of new leads, next to "Leads" in the navigation. Admins only (RLS). */
async function NewLeadsCount() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return null;
  const supabase = await createClient();
  const { count } = await supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "new");
  if (!count) return null;
  return (
    <span className="ml-auto inline-flex min-w-6 justify-center rounded-full bg-attention px-1.5 py-0.5 text-xs font-semibold text-attention-foreground">
      {count}
      <span className="sr-only"> new</span>
    </span>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  const account = (
    <>
      <a
        href="/"
        target="_blank"
        rel="noopener"
        className="-mx-2.5 mb-3 flex min-h-11 items-center gap-3 rounded-(--radius-button) px-2.5 py-2 text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <ExternalLinkIcon aria-hidden="true" className="size-4" />
        View live website
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      <Suspense fallback={<div className="h-20" />}>
        <Account />
      </Suspense>
      <BuildInfo className="mt-3" />
    </>
  );

  const badges = {
    "/admin/leads": (
      <Suspense fallback={null}>
        <NewLeadsCount />
      </Suspense>
    ),
  };

  return (
    <div data-theme="admin" className="flex min-h-full flex-1 flex-col lg:flex-row">
      <a
        href="#main"
        className="sr-only z-50 rounded-(--radius-button) bg-primary px-4 py-2 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <AdminMobileBar account={account} badges={badges} />
      <aside
        data-admin-rail
        className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-7 overflow-y-auto px-3.5 py-5 lg:flex"
      >
        <Link href="/admin" className="mx-2.5 w-fit rounded-sm" aria-label="PlaceKeeper admin dashboard">
          <Wordmark />
        </Link>
        <AdminSidebarNav badges={badges} />
        <div className="mt-auto border-t px-2.5 pt-4">{account}</div>
      </aside>
      <main id="main" className="min-w-0 flex-1 px-5 py-8 sm:px-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
