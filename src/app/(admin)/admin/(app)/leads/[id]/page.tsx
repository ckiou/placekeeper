import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon, MailIcon, PhoneIcon } from "lucide-react";

import { LeadForm } from "@/components/admin/leads/lead-form";
import { LeadStatusBadge } from "@/components/admin/leads/leads-table";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { Button } from "@/components/ui/button";
import { appraisalUses } from "@/content/site";
import { requireAdmin } from "@/lib/auth/dal";
import { phoneHref } from "@/lib/content/settings";
import { formatTimestampNZ } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Lead" };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function Content({ params }: PageProps<"/admin/leads/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!uuid.test(id)) notFound();

  const supabase = await createClient();
  const { data: lead } = await supabase
    .from("leads")
    .select(
      "id, name, email, phone, address, region, bedrooms, current_use, message, status, admin_notes, notified_at, source_page, created_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (!lead) notFound();

  const details: [string, React.ReactNode][] = [
    ["Email", lead.email],
    ["Phone", lead.phone || "Not given"],
    ["Property address", lead.address || "–"],
    ["Region", lead.region || "–"],
    ["Bedrooms", lead.bedrooms || "–"],
    ["Used now as", appraisalUses.find((u) => u.value === lead.current_use)?.label ?? (lead.current_use || "–")],
    ["Received", formatTimestampNZ(lead.created_at)],
    ["Alert email", lead.notified_at ? `Sent ${formatTimestampNZ(lead.notified_at)}` : "Not emailed"],
    ["Sent from", lead.source_page || "–"],
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <PageTitle>{lead.name}</PageTitle>
        <LeadStatusBadge status={lead.status} />
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild>
          <a href={`mailto:${lead.email}?subject=${encodeURIComponent("Your PlaceKeeper rental appraisal")}`}>
            <MailIcon aria-hidden="true" /> Email {lead.name.split(" ")[0]}
          </a>
        </Button>
        {lead.phone && (
          <Button asChild variant="outline">
            <a href={phoneHref(lead.phone)}>
              <PhoneIcon aria-hidden="true" /> Call {lead.phone}
            </a>
          </Button>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_minmax(0,22rem)]">
        <section aria-labelledby="lead-details" className="rounded-(--radius-panel) border bg-card p-5 sm:p-7">
          <h2 id="lead-details" className="text-xl font-semibold tracking-tight">
            Their request
          </h2>
          <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
            {details.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="font-semibold">{label}</dt>
                <dd className="break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-6 font-semibold">Message</h3>
          <p className="mt-2 whitespace-pre-wrap">{lead.message || "No message."}</p>
        </section>

        <LeadForm id={lead.id} initialValues={{ status: lead.status, adminNotes: lead.admin_notes ?? "" }} />
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/admin/leads/[id]">) {
  return (
    <>
      <Link
        href="/admin/leads"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Leads
      </Link>
      <Suspense fallback={<PanelSkeleton />}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
