import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { UserForm } from "@/components/admin/users/user-form";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Add a user" };

async function Content() {
  await requireAdmin();
  return (
    <div className="mt-8 max-w-3xl rounded-(--radius-panel) border bg-card p-5 sm:p-7">
      <UserForm id={null} />
    </div>
  );
}

export default function Page() {
  return (
    <>
      <Link href="/admin/users" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Users
      </Link>
      <PageTitle description="They get full admin access: properties, owners, payout details, bookings, statements, the website and other users.">
        Add a user
      </PageTitle>
      <Suspense fallback={<PanelSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
