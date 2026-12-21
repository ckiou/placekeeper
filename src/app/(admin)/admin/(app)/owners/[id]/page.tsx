import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { EditorSection } from "@/components/admin/form-field";
import { InviteButton } from "@/components/admin/owners/invite-button";
import { OwnerDetailsForm } from "@/components/admin/owners/owner-details-form";
import { PayoutForm } from "@/components/admin/owners/payout-form";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { formatTimestampNZ } from "@/lib/format";
import { getOwnerForAdmin } from "@/lib/owners/admin-data";
import { bpsToPercent, idSchema } from "@/lib/validation/properties";

export const metadata: Metadata = { title: "Owner" };

async function Content({ params }: PageProps<"/admin/owners/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const o = await getOwnerForAdmin(id);
  if (!o) notFound();

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <PageTitle>{o.name}</PageTitle>
        <span
          className={
            o.status.kind === "active"
              ? "rounded-full border px-2.5 py-0.5 text-xs font-semibold"
              : "rounded-full border-2 border-foreground bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground"
          }
        >
          Portal: {o.statusLabel}
        </span>
      </div>

      <div className="mt-8 grid gap-8">
        <EditorSection
          id="portal"
          title="Owner portal"
          description={
            o.status.kind === "active"
              ? o.lastSignInAt
                ? `Last logged in ${formatTimestampNZ(o.lastSignInAt)}.`
                : "They've opened their invite."
              : o.status.kind === "invited"
                ? "They haven't opened their invite yet. Links expire after an hour, so you can send it again."
                : "Invite them when their properties are set up. They log in with a link emailed to them; no password."
          }
        >
          <InviteButton id={o.id} status={o.status.kind} />
        </EditorSection>
        <EditorSection id="details" title="Details">
          <OwnerDetailsForm id={o.id} initialValues={o.details} emailLocked={o.hasLogin} />
        </EditorSection>
        <EditorSection
          id="payout"
          title="Payout details"
          description="Owners can enter these in their portal. Encrypted when saved; shown in full only when you choose Show."
        >
          <PayoutForm id={o.id} masked={o.masked} gstRegistered={o.details.gstRegistered} />
        </EditorSection>
        <EditorSection id="properties" title="Properties">
          {o.properties.length === 0 ? (
            <p className="text-muted-foreground">
              None yet. Link owners from a property&apos;s page in{" "}
              <Link href="/admin/properties" className="font-medium text-brand underline underline-offset-4">
                Properties
              </Link>
              .
            </p>
          ) : (
            <ul className="grid gap-2">
              {o.properties.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/properties/${p.id}`} className="font-semibold underline-offset-4 hover:underline">
                    {p.name}
                  </Link>{" "}
                  <span className="text-muted-foreground">
                    · {bpsToPercent(p.shareBps)}% share{p.archived ? " · archived" : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </EditorSection>
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/admin/owners/[id]">) {
  return (
    <>
      <Link href="/admin/owners" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Owners
      </Link>
      <Suspense fallback={<PanelSkeleton />}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
