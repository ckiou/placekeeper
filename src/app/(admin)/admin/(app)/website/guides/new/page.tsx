import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { GuideForm } from "@/components/admin/cms/guide-form";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { mediaUrl } from "@/lib/content/get-content";

export const metadata: Metadata = { title: "New guide" };

async function Content() {
  await requireAdmin();
  return (
    <GuideForm
      id={null}
      coverUrl={null}
      mediaBaseUrl={mediaUrl("").replace(/\/$/, "")}
      initialValues={{
        title: "",
        slug: "",
        excerpt: "",
        bodyMarkdown: "",
        coverImagePath: null,
        coverImageAlt: "",
        region: "",
        status: "draft",
        publishedAtLocal: "",
        seoTitle: "",
        seoDescription: "",
      }}
    />
  );
}

export default function Page() {
  return (
    <>
      <Link
        href="/admin/website/guides"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Guides
      </Link>
      <PageTitle>New guide</PageTitle>
      <Suspense fallback={<PanelSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
