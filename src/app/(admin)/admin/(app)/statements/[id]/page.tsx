import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon, DownloadIcon } from "lucide-react";

import { EditorSection } from "@/components/admin/form-field";
import {
  ActionButton,
  AdjustmentForm,
  RemoveLineButton,
  VoidForm,
} from "@/components/admin/statements/statement-controls";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { StatementBody } from "@/components/statements/statement-body";
import { StatusBadge } from "@/components/statements/status-badge";
import { requireAdmin } from "@/lib/auth/dal";
import { formatMonth } from "@/lib/bookings/calendar";
import { formatTimestampNZ } from "@/lib/format";
import {
  addAdjustment,
  deleteDraft,
  issueStatement,
  refreshDraft,
  removeAdjustment,
  resendStatementEmail,
  voidStatement,
} from "@/lib/statements/admin-actions";
import { getDraftChecks, getOwnerPropertyOptions } from "@/lib/statements/admin-data";
import { getStatementView } from "@/lib/statements/data";
import { idSchema } from "@/lib/validation/properties";

export const metadata: Metadata = { title: "Statement" };

async function Content({ params }: PageProps<"/admin/statements/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const v = await getStatementView(id);
  if (!v) notFound();
  const draft = v.status === "draft";
  const [checks, properties] = draft
    ? await Promise.all([getDraftChecks(v.ownerId, v.month), getOwnerPropertyOptions(v.ownerId)])
    : [null, []];
  const blocked = !!checks && (checks.missing.length > 0 || checks.missingFee.length > 0);

  const details = [
    v.number,
    v.issuedAt && `Issued ${formatTimestampNZ(v.issuedAt)}`,
    v.status === "issued" && (v.emailedAt ? `Emailed ${formatTimestampNZ(v.emailedAt)}` : "Not emailed"),
    draft && `Draft, worked out ${formatTimestampNZ(v.updatedAt)}`,
  ].filter(Boolean);

  return (
    <>
      <Link
        href={`/admin/statements?month=${v.month}`}
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Statements for {formatMonth(v.month)}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <PageTitle description={details.join(" · ")}>
          {v.ownerName}, {formatMonth(v.month)}
        </PageTitle>
        <StatusBadge status={v.status} />
      </div>

      {v.status === "void" && (
        <p className="mt-6 max-w-3xl rounded-(--radius-panel) border-2 border-foreground p-4">
          <strong>Voided {v.voidedAt && formatTimestampNZ(v.voidedAt)}:</strong> {v.voidReason}{" "}
          <Link href={`/admin/statements?month=${v.month}`} className="font-medium text-brand underline underline-offset-4">
            Prepare a corrected one
          </Link>
        </p>
      )}

      {checks && blocked && (
        <div className="mt-6 max-w-3xl rounded-(--radius-panel) border-2 border-foreground bg-primary p-4">
          <p className="font-semibold">Before this can be issued:</p>
          <ul className="mt-2 grid list-disc gap-1 pl-5">
            {checks.missing.map((m) => (
              <li key={m.bookingId}>
                <Link href={`/admin/bookings/${m.bookingId}#amounts`} className="underline underline-offset-4">
                  Enter the amounts for {m.label}
                </Link>
              </li>
            ))}
            {checks.missingFee.map((name) => (
              <li key={name}>Set a management fee for {name} (Properties)</li>
            ))}
          </ul>
          <p className="mt-2 text-sm">Then refresh this draft.</p>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="max-w-3xl">
          <StatementBody
            statement={v}
            adjustmentAction={draft ? (line) => <RemoveLineButton action={removeAdjustment.bind(null, v.id, line.id)} /> : undefined}
          />
        </div>

        <aside aria-label="Actions" className="grid content-start gap-6">
          {draft ? (
            <>
              <ActionButton
                action={issueStatement.bind(null, v.id)}
                label="Issue statement"
                pendingLabel="Issuing…"
                confirm="Issue this statement? It can't be changed afterwards, and the owner is emailed a link."
              />
              <ActionButton action={refreshDraft.bind(null, v.id)} label="Refresh from bookings" pendingLabel="Refreshing…" variant="outline" />
              <ActionButton
                action={deleteDraft.bind(null, v.id)}
                label="Delete draft"
                pendingLabel="Deleting…"
                variant="outline"
                confirm="Delete this draft and its adjustments?"
                redirectTo={`/admin/statements?month=${v.month}`}
              />
            </>
          ) : (
            <>
              <a
                href={`/admin/statements/${v.id}/pdf`}
                className="inline-flex w-fit items-center gap-2 rounded-full border-2 border-foreground px-4 py-2 font-medium"
              >
                <DownloadIcon aria-hidden="true" className="size-4" /> Download PDF
              </a>
              {v.status === "issued" && (
                <ActionButton
                  action={resendStatementEmail.bind(null, v.id)}
                  label={v.emailedAt ? "Send email again" : "Send email"}
                  pendingLabel="Sending…"
                  variant="outline"
                />
              )}
            </>
          )}
        </aside>
      </div>

      {draft && (
        <div className="mt-10 max-w-3xl">
          <EditorSection
            id="adjustment"
            title="Add an adjustment"
            description="A charge you paid for the owner (e.g. a repair) or a credit. Kept when the draft is refreshed."
          >
            <AdjustmentForm action={addAdjustment.bind(null, v.id)} properties={properties} />
          </EditorSection>
        </div>
      )}

      {v.status === "issued" && (
        <div className="mt-10 max-w-3xl">
          <EditorSection
            id="void"
            title="Void this statement"
            description="If something's wrong, void it, then prepare a corrected statement for the month. The owner keeps both, with this one marked as replaced."
          >
            <VoidForm action={voidStatement.bind(null, v.id)} />
          </EditorSection>
        </div>
      )}
    </>
  );
}

export default function Page(props: PageProps<"/admin/statements/[id]">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content {...props} />
    </Suspense>
  );
}
