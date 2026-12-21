import type { Metadata } from "next";
import { Suspense } from "react";

import { MagicLinkForm } from "@/components/auth/magic-link-form";

export const metadata: Metadata = {
  title: "Owner login",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <div className="px-5 py-20 sm:py-32">
      <div className="mx-auto max-w-sm">
        <h1 className="text-4xl font-medium tracking-tighter">Owner login</h1>
        <p className="mt-2 text-muted-foreground">
          Enter your email and we&apos;ll send you a secure login link. No password needed.
        </p>
        <Suspense>
          <MagicLinkForm />
        </Suspense>
      </div>
    </div>
  );
}
