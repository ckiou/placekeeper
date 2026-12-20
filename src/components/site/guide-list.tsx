"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

export type GuideCard = {
  slug: string;
  title: string;
  excerpt: string | null;
  region: string | null;
  dateLabel: string;
  publishedAt: string;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
};

/** Published guides with a region filter. */
export function GuideList({ guides, regions }: { guides: GuideCard[]; regions: string[] }) {
  const [region, setRegion] = useState<string | null>(null);
  const shown = region ? guides.filter((g) => g.region === region || g.region === null) : guides;

  if (guides.length === 0) {
    return <p className="text-lg text-muted-foreground">Our first guides are on the way. Check back soon.</p>;
  }

  return (
    <>
      <div role="group" aria-label="Filter by region" className="flex flex-wrap gap-2">
        {[null, ...regions].map((r) => (
          <button
            key={r ?? "all"}
            type="button"
            aria-pressed={region === r}
            onClick={() => setRegion(r)}
            className="rounded-full border-2 border-foreground px-4 py-1.5 text-sm font-semibold aria-pressed:bg-foreground aria-pressed:text-background"
          >
            {r ?? "All regions"}
          </button>
        ))}
      </div>
      <p className="sr-only" role="status">
        {shown.length} guide{shown.length === 1 ? "" : "s"} shown
      </p>
      <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((g) => (
          <li key={g.slug}>
            <article className="relative flex h-full flex-col overflow-hidden rounded-(--radius-panel) bg-card">
              {g.coverImageUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- photo from Supabase Storage
                <img
                  src={g.coverImageUrl}
                  alt={g.coverImageAlt ?? ""}
                  loading="lazy"
                  className="aspect-[3/2] w-full border-b-2 border-foreground object-cover"
                />
              )}
              <div className="flex flex-1 flex-col p-6">
                <p className="text-sm text-muted-foreground">
                  {g.region ?? "All regions"} · <time dateTime={g.publishedAt}>{g.dateLabel}</time>
                </p>
                <h2 className="mt-2 text-2xl font-medium tracking-tight">
                  <Link href={`/guides/${g.slug}`} className="after:absolute after:inset-0">
                    {g.title}
                  </Link>
                </h2>
                {g.excerpt && <p className="mt-2 text-muted-foreground">{g.excerpt}</p>}
                <p aria-hidden="true" className="mt-auto inline-flex items-center gap-1 pt-6 text-sm font-semibold">
                  Read the guide <ArrowRightIcon className="size-4" />
                </p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
