import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { EditorSection } from "@/components/admin/form-field";
import { Pill } from "@/components/admin/pill";
import { UserAccess } from "@/components/admin/users/user-access";
import { UserForm } from "@/components/admin/users/user-form";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/dal";
import { formatTimestampNZ } from "@/lib/format";
import { getUserForAdmin } from "@/lib/users/admin-data";
import { idSchema } from "@/lib/validation/properties";

export const metadata: Metadata = { title: "User" };

async function Content({ params }: PageProps<"/admin/users/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const u = await getUserForAdmin(id);
  if (!u) notFound();
  const isYou = u.id === admin.id;
  const lastLogin = u.lastSignInAt ? `Last logged in ${formatTimestampNZ(u.lastSignInAt)}.` : null;

  const accessNote = {
    active: `${lastLogin ?? "They've opened their invite."} If they forget their password, send a login link; they can then choose a new one under Users.`,
    invited: "They haven't opened their invite yet. Links expire after an hour, so you can send it again.",
    "not-invited": "Their invite email hasn't been sent yet.",
    off: `They can't log in. Their past work, such as statements they issued, is kept.${lastLogin ? ` ${lastLogin}` : ""}`,
  }[u.status.kind];

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <PageTitle>{u.name}</PageTitle>
        <Pill tone={u.status.kind === "invited" || u.status.kind === "not-invited" ? "attention" : "neutral"}>{u.statusLabel}</Pill>
      </div>
      <div className="mt-8 grid gap-8">
        {isYou ? (
          <EditorSection id="access" title="Your login" description="Only another admin can turn off your access.">
            <Button asChild variant="outline">
              <Link href="/admin/password">Change your password</Link>
            </Button>
          </EditorSection>
        ) : (
          <EditorSection id="access" title="Access" description={accessNote}>
            <UserAccess id={u.id} name={u.name} status={u.status.kind} />
          </EditorSection>
        )}
        <EditorSection id="details" title="Details">
          <UserForm id={u.id} initialValues={u.details} />
        </EditorSection>
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/admin/users/[id]">) {
  return (
    <>
      <Link href="/admin/users" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Users
      </Link>
      <Suspense fallback={<PanelSkeleton />}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
