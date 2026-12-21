import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { PageHeader, Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { getPageContent } from "@/lib/content/get-content";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Services",
  description:
    "Full-service holiday-home management in Taupō and Auckland: listings, guests, cleaning and clear monthly owner statements.",
  path: "/services",
});

export default async function ServicesPage() {
  const { intro, short_term, long_term } = await getPageContent("services");
  return (
    <>
      <PageHeader kicker={intro.kicker} title={intro.title} intro={intro.intro} />

      <Section aria-labelledby="str-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading id="str-heading" kicker={short_term.kicker}>
            {short_term.title}
          </SectionHeading>
          <p className="max-w-sm text-muted-foreground">{short_term.aside}</p>
        </div>
        <ol className="mt-12 divide-y border-y">
          {short_term.items.map((s, i) => (
            <li
              key={i}
              className="grid gap-2 py-8 sm:grid-cols-[4rem_1fr_1.4fr] sm:items-baseline sm:gap-8"
            >
              <span className="text-sm text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="text-xl font-medium tracking-tight sm:text-2xl">{s.title}</h3>
              <p className="text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section aria-labelledby="ltr-heading" className="pt-0 sm:pt-0">
        <div className="rounded-(--radius-panel) bg-surface p-8 sm:p-14">
          <p className="inline-flex items-center gap-2 rounded-(--radius-button) border border-input bg-background px-3 py-1 text-xs font-medium">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
            {long_term.badge}
          </p>
          <h2 id="ltr-heading" className="mt-6 text-3xl font-medium tracking-tight sm:text-5xl">
            {long_term.title}
          </h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">{long_term.text}</p>
          <Button asChild size="lg" variant="outline" className="mt-8 bg-background">
            <Link href="/appraisal?use=long-term-rental">
              {long_term.button} <ArrowRightIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Section>
    </>
  );
}
