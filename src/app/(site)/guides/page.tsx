import type { Metadata } from "next";

import { GuideList } from "@/components/site/guide-list";
import { PageHeader, Section } from "@/components/site/section";
import { getPublishedPosts } from "@/lib/content/get-content";
import { postRegions } from "@/lib/content/posts";
import { formatTimestampDateNZ } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Guides",
  description:
    "Local guides and tips for holiday-home owners and guests in Auckland and Taupō.",
  path: "/guides",
});

export default async function GuidesPage() {
  const posts = await getPublishedPosts();
  return (
    <>
      <PageHeader
        kicker="Guides"
        title="Local know-how."
        intro="Tips for holiday-home owners, and the best of Auckland and Taupō for your guests."
      />
      <Section aria-label="Guides" className="pt-10 sm:pt-14">
        <GuideList
          regions={[...postRegions]}
          guides={posts.map((p) => ({
            slug: p.slug,
            title: p.title,
            excerpt: p.excerpt,
            region: p.region,
            publishedAt: p.publishedAt,
            dateLabel: formatTimestampDateNZ(p.publishedAt),
            coverImageUrl: p.coverImageUrl,
            coverImageAlt: p.coverImageAlt,
          }))}
        />
      </Section>
    </>
  );
}
