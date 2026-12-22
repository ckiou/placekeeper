import type { Metadata } from "next";
import { Suspense } from "react";

import { PasswordForm } from "@/components/admin/users/password-form";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Your password" };

async function Content({ searchParams }: PageProps<"/admin/password">) {
  const admin = await requireAdmin();
  // New team users land here from their invite email (src/app/auth/confirm/route.ts).
  const welcome = (await searchParams).welcome === "1";
  return (
    <>
      <PageTitle description={welcome ? "Choose a password to finish setting up your login." : `For ${admin.email}.`}>
        {welcome ? "Welcome to PlaceKeeper" : "Your password"}
      </PageTitle>
      <div className="mt-8 max-w-md rounded-(--radius-panel) border bg-card p-5 sm:p-7">
        <PasswordForm email={admin.email} welcome={welcome} />
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/admin/password">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content {...props} />
    </Suspense>
  );
}
