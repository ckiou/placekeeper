import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SettingsIcon } from "lucide-react";

import { ActionButton } from "@/components/admin/statements/statement-controls";
import { StatusBadge } from "@/components/statements/status-badge";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { formatMonth } from "@/lib/bookings/calendar";
import { formatNZD, todayInNZ } from "@/lib/format";
import { prepareDrafts } from "@/lib/statements/admin-actions";
import { getMonthOverview } from "@/lib/statements/admin-data";
import { previousMonth } from "@/lib/statements/calculate";
import { monthSchema } from "@/lib/validation/statements";

export const metadata: Metadata = { title: "Statements" };

async function Content({ searchParams }: PageProps<"/admin/statements">) {
  await requireAdmin();
  const query = await searchParams;
  const asked = typeof query.month === "string" ? query.month : "";
  const month = monthSchema.safeParse(asked).success ? asked : previousMonth(todayInNZ());
  const rows = await getMonthOverview(month);
  const missing = rows.reduce((n, r) => n + r.missing.length, 0);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle description="Owner statements for stays that checked out in the month. Prepare drafts, check them, then issue.">
          Statements
        </PageTitle>
        <Link href="/admin/statements/settings" className="inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline">
          <SettingsIcon aria-hidden="true" className="size-4" /> Statement settings
        </Link>
      </div>

      <div className="mt-8 flex flex-wrap items-end gap-6">
        <form method="get" className="flex items-end gap-3">
          <div className="grid gap-2">
            <label htmlFor="month" className="text-sm font-medium">
              Month
            </label>
            <input
              id="month"
              name="month"
              type="month"
              defaultValue={month}
              className="h-11 rounded-lg border border-input bg-transparent px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
          </div>
          <button type="submit" className="h-11 rounded-full border-2 border-foreground px-4 font-medium">
            Show
          </button>
        </form>
        <ActionButton action={prepareDrafts.bind(null, month)} label={`Prepare drafts for ${formatMonth(month)}`} pendingLabel="Preparing…" />
      </div>

      {missing > 0 && (
        <p className="mt-6 max-w-3xl rounded-(--radius-panel) border-2 border-foreground bg-primary p-4 font-medium">
          {missing} {missing === 1 ? "stay needs its amounts" : "stays need their amounts"} before{" "}
          {missing === 1 ? "its statement" : "their statements"} can be issued.
        </p>
      )}

      {rows.length === 0 ? (
        <p className="mt-8 text-muted-foreground">No stays checked out in {formatMonth(month)}.</p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-(--radius-panel) border bg-card">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Statements for {formatMonth(month)}</caption>
            <thead className="border-b text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Owner</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Stays</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Net payable</th>
                <th scope="col" className="px-4 py-3 font-medium">To do</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((r) => (
                <tr key={r.ownerId} className="align-top">
                  <th scope="row" className="px-4 py-3 font-semibold">
                    {r.statement ? (
                      <Link href={`/admin/statements/${r.statement.id}`} className="text-brand underline underline-offset-4">
                        {r.ownerName}
                      </Link>
                    ) : (
                      r.ownerName
                    )}
                    {r.voided.map((v) => (
                      <p key={v.id} className="mt-1 text-xs font-normal">
                        <Link href={`/admin/statements/${v.id}`} className="underline underline-offset-4">
                          {v.number} (void)
                        </Link>
                      </p>
                    ))}
                  </th>
                  <td className="px-4 py-3">
                    {r.statement ? <StatusBadge status={r.statement.status} /> : <span className="text-muted-foreground">Not prepared</span>}
                    {r.statement?.number && <p className="mt-1 text-xs text-muted-foreground">{r.statement.number}</p>}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.stays}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.statement ? formatNZD(r.statement.netPayoutCents) : "–"}</td>
                  <td className="px-4 py-3">
                    {r.missing.length > 0 && (
                      <ul className="grid gap-1">
                        {r.missing.map((m) => (
                          <li key={m.bookingId}>
                            <Link href={`/admin/bookings/${m.bookingId}#amounts`} className="text-brand underline underline-offset-4">
                              Enter amounts: {m.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                    {r.statement?.status === "issued" && !r.statement.emailedAt && (
                      <p className="text-muted-foreground">Not emailed yet</p>
                    )}
                    {r.statement?.status === "draft" && r.missing.length === 0 && <p>Ready to check and issue</p>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default function Page(props: PageProps<"/admin/statements">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content {...props} />
    </Suspense>
  );
}
