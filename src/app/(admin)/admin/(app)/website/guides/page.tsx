import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon, PlusIcon } from "lucide-react";

import { type GuideRow, GuidesTable } from "@/components/admin/cms/guides-table";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/dal";
import { postState } from "@/lib/content/posts";
import { formatTimestampDateNZ } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Guides" };

async function Content({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireAdmin();
  const { deleted } = await searchParams;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select("id, title, slug, region, status, published_at, updated_at")
    .order("updated_at", { ascending: false });
  if (error) throw new Error("Couldn't load the guides.");

  const rows: GuideRow[] = data.map((p) => {
    const date = p.status === "published" && p.published_at ? p.published_at : p.updated_at;
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      region: p.region,
      state: postState(p.status, p.published_at),
      date,
      dateLabel: formatTimestampDateNZ(date),
    };
  });

  return (
    <>
      {deleted && (
        <p role="status" className="mb-4 rounded-lg bg-secondary p-3 text-sm">
          Guide deleted.
        </p>
      )}
      <GuidesTable rows={rows} />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/website/guides">) {
  return (
    <>
      <Link
        href="/admin/website"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Website
      </Link>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <PageTitle description="Blog posts and local guides. Only published guides appear on the website.">
          Guides
        </PageTitle>
        <Button asChild>
          <Link href="/admin/website/guides/new">
            <PlusIcon aria-hidden="true" /> New guide
          </Link>
        </Button>
      </div>
      <Suspense fallback={<PanelSkeleton />}>
        <Content searchParams={searchParams as Promise<{ deleted?: string }>} />
      </Suspense>
    </>
  );
}
