import type { Metadata } from "next";

import { LoginPlaceholder } from "@/components/site/login-placeholder";

export const metadata: Metadata = {
  title: "Owner login",
};

export default function LoginPage() {
  return (
    <div className="bg-sand px-4 py-16 sm:py-24">
      <div className="mx-auto max-w-md rounded-2xl border bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Owner login</h1>
        <p className="mt-2 text-muted-foreground">
          Enter your email and we&apos;ll send you a secure login link. No password needed.
        </p>
        <LoginPlaceholder />
      </div>
    </div>
  );
}
