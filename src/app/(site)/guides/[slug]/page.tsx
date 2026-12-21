import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";

import { MarkdownArticle } from "@/components/site/markdown";
import { Container } from "@/components/site/section";
import { getPost, getPublishedPosts } from "@/lib/content/get-content";
import { formatTimestampDateNZ } from "@/lib/format";
import { defaultOgImage, openGraphDefaults } from "@/lib/seo";

/**
 * Published guides are prerendered at build time; guides published later render on
 * their first visit. Cache Components needs at least one value, so with no guides yet
 * a placeholder stands in (it shows "not found").
 */
export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.length > 0 ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "no-guides-yet" }];
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return { title: "Guide not found", robots: { index: false } };
  const title = post.seoTitle ?? post.title;
  const description = post.seoDescription ?? post.excerpt ?? undefined;
  const path = `/guides/${post.slug}`;
  // A cover photo replaces the shared Open Graph image for this guide.
  const images = post.coverImageUrl ? [{ url: post.coverImageUrl, alt: post.coverImageAlt ?? "" }] : [defaultOgImage];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...openGraphDefaults,
      type: "article",
      title,
      description,
      url: path,
      publishedTime: post.publishedAt,
      images,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  // Read up front (allowed with generateStaticParams), so a missing or unpublished
  // guide answers with a real 404.
  const post = await getPost((await params).slug);
  if (!post) notFound();

  return (
    <Container className="max-w-3xl pt-12 pb-24 sm:pt-20">
      <Link href="/guides" className="inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> All guides
      </Link>
      <article className="mt-8">
        <header>
          <p className="text-sm font-semibold text-muted-foreground">
            {post.region ?? "All regions"} ·{" "}
            <time dateTime={post.publishedAt}>{formatTimestampDateNZ(post.publishedAt)}</time>
          </p>
          <h1 className="mt-4 text-4xl font-medium tracking-tighter text-balance sm:text-6xl sm:leading-[1.02]">
            {post.title}
          </h1>
          {post.excerpt && <p className="mt-6 text-lg text-muted-foreground sm:text-xl">{post.excerpt}</p>}
        </header>
        {post.coverImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- photo from Supabase Storage
          <img
            src={post.coverImageUrl}
            alt={post.coverImageAlt ?? ""}
            className="mt-10 aspect-[3/2] w-full rounded-(--radius-photo) border-2 border-foreground object-cover"
          />
        )}
        <MarkdownArticle className="mt-10">{post.bodyMarkdown}</MarkdownArticle>
      </article>
    </Container>
  );
}
