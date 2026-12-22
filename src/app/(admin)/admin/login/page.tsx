import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminLoginForm } from "@/components/auth/admin-login-form";
import { Wordmark } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Admin login",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main id="main" data-theme="admin" className="flex flex-1 items-center justify-center px-5 py-16">
      <div className="w-full max-w-sm">
        <Link href="/" className="inline-block rounded-sm" aria-label="PlaceKeeper website">
          <Wordmark />
        </Link>
        <div className="mt-8 rounded-(--radius-panel) bg-card p-6 sm:p-8">
          <h1 className="text-3xl font-semibold tracking-tight">Admin login</h1>
          <p className="mt-2 text-muted-foreground">For the PlaceKeeper team. Owners log in with an email link.</p>
          <Suspense>
            <AdminLoginForm />
          </Suspense>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Property owner?{" "}
          <Link href="/login" className="font-medium text-brand underline underline-offset-4">
            Owner login
          </Link>
        </p>
      </div>
    </main>
  );
}
