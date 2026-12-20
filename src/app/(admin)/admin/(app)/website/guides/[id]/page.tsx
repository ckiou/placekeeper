import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { GuideForm } from "@/components/admin/cms/guide-form";
import { PageTitle, PanelSkeleton } from "@/components/portal/coming-soon";
import { requireAdmin } from "@/lib/auth/dal";
import { mediaUrl } from "@/lib/content/get-content";
import type { PostRegion } from "@/lib/content/posts";
import { isoToNzLocal } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit guide" };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function Content({ params, searchParams }: PageProps<"/admin/website/guides/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { created } = (await searchParams) as { created?: string };
  if (!uuid.test(id)) notFound();

  const supabase = await createClient();
  const { data: post } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();
  if (!post) notFound();

  return (
    <>
      <PageTitle>{post.title}</PageTitle>
      {created && (
        <p role="status" className="mt-4 rounded-lg bg-secondary p-3 text-sm">
          Guide created.
        </p>
      )}
      <GuideForm
        id={post.id}
        coverUrl={post.cover_image_path ? mediaUrl(post.cover_image_path) : null}
        mediaBaseUrl={mediaUrl("").replace(/\/$/, "")}
        initialValues={{
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt ?? "",
          bodyMarkdown: post.body_markdown,
          coverImagePath: post.cover_image_path,
          coverImageAlt: post.cover_image_alt ?? "",
          region: (post.region as PostRegion | null) ?? "",
          status: post.status,
          publishedAtLocal: post.published_at ? isoToNzLocal(post.published_at) : "",
          seoTitle: post.seo_title ?? "",
          seoDescription: post.seo_description ?? "",
        }}
      />
    </>
  );
}

export default function Page(props: PageProps<"/admin/website/guides/[id]">) {
  return (
    <>
      <Link
        href="/admin/website/guides"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Guides
      </Link>
      <Suspense fallback={<PanelSkeleton />}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
