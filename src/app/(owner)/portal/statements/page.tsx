import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRightIcon } from "lucide-react";

import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { StatusBadge } from "@/components/statements/status-badge";
import { requireOwner } from "@/lib/auth/dal";
import { formatMonth } from "@/lib/bookings/calendar";
import { formatNZD, formatTimestampDateNZ } from "@/lib/format";
import { getMyStatements } from "@/lib/statements/data";

export const metadata: Metadata = { title: "Statements" };

async function Content() {
  await requireOwner();
  // RLS: only this owner's issued (and replaced) statements come back.
  const statements = await getMyStatements();
  return (
    <>
      <PageTitle description="Your monthly statements, for stays that checked out in each month.">Statements</PageTitle>
      {statements.length === 0 ? (
        <p className="mt-8 max-w-xl rounded-(--radius-panel) bg-card p-5 text-muted-foreground">
          Your first statement appears here early in the month after your first guests check out. We&apos;ll email you
          when it&apos;s ready.
        </p>
      ) : (
        <ul className="mt-8 grid max-w-2xl gap-3">
          {statements.map((s) => (
            <li key={s.id}>
              <Link
                href={`/portal/statements/${s.id}`}
                className="flex items-center justify-between gap-4 rounded-(--radius-panel) border bg-card p-4 hover:border-foreground"
              >
                <div className="min-w-0">
                  <p className="font-semibold">{formatMonth(s.month)}</p>
                  <p className="text-sm text-muted-foreground">
                    {s.number}
                    {s.issuedAt && ` · Issued ${formatTimestampDateNZ(s.issuedAt)}`}
                  </p>
                  {s.status === "void" && (
                    <p className="mt-1">
                      <StatusBadge status="void" owner />
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Net payable</p>
                    <p className={s.status === "void" ? "font-semibold tabular-nums line-through" : "font-semibold tabular-nums"}>
                      {formatNZD(s.netPayoutCents)}
                    </p>
                  </div>
                  <ChevronRightIcon aria-hidden="true" className="size-5" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content />
    </Suspense>
  );
}
