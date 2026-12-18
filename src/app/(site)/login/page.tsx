import type { Metadata } from "next";

import { LoginPlaceholder } from "@/components/site/login-placeholder";

export const metadata: Metadata = {
  title: "Owner login",
};

export default function LoginPage() {
  return (
    <div className="px-5 py-20 sm:py-32">
      <div className="mx-auto max-w-sm">
        <h1 className="text-4xl font-medium tracking-tighter">Owner login</h1>
        <p className="mt-2 text-muted-foreground">
          Enter your email and we&apos;ll send you a secure login link. No password needed.
        </p>
        <LoginPlaceholder />
      </div>
    </div>
  );
}
