import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon, EyeIcon } from "lucide-react";

import { SectionForm } from "@/components/admin/cms/section-form";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/dal";
import { getAdminSections } from "@/lib/content/admin-data";
import { pages } from "@/lib/content/sections";

export const metadata: Metadata = { title: "Edit page text" };

async function Editor({ params }: { params: Promise<{ page: string }> }) {
  await requireAdmin();
  const { page: pageKey } = await params;
  const page = pages.find((p) => p.key === pageKey);
  if (!page) notFound();
  const sections = await getAdminSections(page.key);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle description="Save a draft to preview it, then publish when it's ready.">
          {page.label} page
        </PageTitle>
        <Button asChild variant="outline">
          <a href={`/admin/website/preview?page=${page.key}`} target="_blank" rel="noopener">
            <EyeIcon aria-hidden="true" /> Preview drafts
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </Button>
      </div>
      <div className="mt-8 grid gap-6">
        {sections.map((s) => (
          <SectionForm key={s.key} page={page.key} sectionKey={s.key} initialValues={s.values} status={s.status} />
        ))}
      </div>
    </>
  );
}

export default function Page({ params }: PageProps<"/admin/website/pages/[page]">) {
  return (
    <>
      <Link
        href="/admin/website"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Website
      </Link>
      <Suspense fallback={<PanelSkeleton />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}
