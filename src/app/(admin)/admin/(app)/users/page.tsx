import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlusIcon } from "lucide-react";

import { UsersTable } from "@/components/admin/users/users-table";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/dal";
import { formatTimestampNZ } from "@/lib/format";
import { getUsersForAdmin } from "@/lib/users/admin-data";

export const metadata: Metadata = { title: "Users" };

async function Content() {
  const admin = await requireAdmin();
  const users = await getUsersForAdmin();
  return (
    <UsersTable
      rows={users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        status: u.statusLabel,
        lastLogin: u.lastSignInAt ? formatTimestampNZ(u.lastSignInAt) : "",
        isYou: u.id === admin.id,
      }))}
    />
  );
}

export default function Page() {
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <PageTitle
          description={
            <>
              Your team&apos;s logins to this admin portal. Property owners are invited from{" "}
              <Link href="/admin/owners" className="font-medium text-brand underline underline-offset-4">
                Owners
              </Link>
              .
            </>
          }
        >
          Users
        </PageTitle>
        <Button asChild>
          <Link href="/admin/users/new">
            <PlusIcon aria-hidden="true" /> Add a user
          </Link>
        </Button>
      </div>
      <Suspense fallback={<PanelSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
