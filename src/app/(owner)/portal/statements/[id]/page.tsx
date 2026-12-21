import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon, DownloadIcon } from "lucide-react";

import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { StatementBody } from "@/components/statements/statement-body";
import { StatusBadge } from "@/components/statements/status-badge";
import { requireOwner } from "@/lib/auth/dal";
import { formatMonth } from "@/lib/bookings/calendar";
import { formatTimestampDateNZ } from "@/lib/format";
import { getStatementView } from "@/lib/statements/data";
import { idSchema } from "@/lib/validation/properties";

export const metadata: Metadata = { title: "Statement" };

async function Content({ params }: PageProps<"/portal/statements/[id]">) {
  await requireOwner();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  // RLS: another owner's statement, or a draft, reads as "not found".
  const v = await getStatementView(id);
  if (!v || v.status === "draft") notFound();

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <PageTitle
          description={[v.number, v.issuedAt && `Issued ${formatTimestampDateNZ(v.issuedAt)}`].filter(Boolean).join(" · ")}
        >
          {formatMonth(v.month)}
        </PageTitle>
        {v.status === "void" && <StatusBadge status="void" owner />}
      </div>

      {v.status === "void" && (
        <p className="mt-6 max-w-2xl rounded-(--radius-panel) border-2 border-foreground p-4">
          This statement was replaced by a corrected one{v.voidReason ? `: ${v.voidReason}` : "."}
        </p>
      )}

      <a
        href={`/portal/statements/${v.id}/pdf`}
        className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-foreground bg-primary px-5 font-semibold"
      >
        <DownloadIcon aria-hidden="true" className="size-4" /> Download PDF
      </a>

      <div className="mt-8 max-w-2xl">
        <StatementBody statement={v} />
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/portal/statements/[id]">) {
  return (
    <>
      <Link href="/portal/statements" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Statements
      </Link>
      <Suspense fallback={<PanelSkeleton />}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
