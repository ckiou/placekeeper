import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { type LeadRow, LeadsTable } from "@/components/admin/leads/leads-table";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { getSiteSettings } from "@/lib/content/get-content";
import { formatTimestampNZ } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Leads" };

async function Content() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data, error }, settings] = await Promise.all([
    supabase
      .from("leads")
      .select("id, name, region, bedrooms, status, notified_at, created_at")
      .order("created_at", { ascending: false })
      .limit(500),
    getSiteSettings(),
  ]);
  if (error) throw new Error("Couldn't load the leads.");

  const rows: LeadRow[] = data.map((l) => ({
    id: l.id,
    name: l.name,
    region: l.region,
    bedrooms: l.bedrooms,
    status: l.status,
    emailed: l.notified_at !== null,
    receivedAt: l.created_at,
    receivedLabel: formatTimestampNZ(l.created_at),
  }));

  return (
    <>
      {settings.isPlaceholder && (
        <p role="status" className="mb-6 rounded-(--radius-panel) border-2 border-foreground bg-secondary p-4 text-sm">
          <strong>Email alerts are off</strong> until you set your contact email in{" "}
          <Link href="/admin/website/contact" className="font-medium text-brand underline underline-offset-4">
            Website &gt; Contact details
          </Link>
          . New requests still appear here.
        </p>
      )}
      <LeadsTable rows={rows} />
    </>
  );
}

export default function Page() {
  return (
    <>
      <div className="mb-8">
        <PageTitle description="Appraisal requests from the website. New ones are emailed to your contact email.">
          Leads
        </PageTitle>
      </div>
      <Suspense fallback={<PanelSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
