import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { PhotoPlaceholder } from "@/components/site/photo-placeholder";
import { Container, PageHeader, Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { regions } from "@/content/site";
import { getPageContent } from "@/lib/content/get-content";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description:
    "PlaceKeeper is a local holiday-home management company looking after places in Taupō and Auckland.",
  path: "/about",
});

export default async function AboutPage() {
  const { intro, story, values, regions: where } = await getPageContent("about");
  return (
    <>
      <PageHeader kicker={intro.kicker} title={intro.title} intro={intro.intro} />

      <Container className="pt-14 sm:pt-20">
        <PhotoPlaceholder
          tone="sand"
          caption="Photo: the PlaceKeeper team on the Taupō lakefront"
          className="aspect-[4/3] sm:aspect-[21/9]"
        />
      </Container>

      <Section aria-labelledby="story-heading">
        <div className="grid gap-10 lg:grid-cols-2">
          <SectionHeading id="story-heading" kicker={story.kicker}>
            {story.title}
          </SectionHeading>
          <div className="space-y-5 text-lg text-muted-foreground lg:pt-9">
            {story.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      </Section>

      <Section aria-labelledby="values-heading" className="pt-0 sm:pt-0">
        <SectionHeading id="values-heading" kicker={values.kicker}>
          {values.title}
        </SectionHeading>
        <ul className="mt-12 grid gap-10 md:grid-cols-3">
          {values.items.map((v, i) => (
            <li key={i} className="border-t pt-6">
              <h3 className="text-xl font-medium tracking-tight">{v.title}</h3>
              <p className="mt-2 text-muted-foreground">{v.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section aria-labelledby="regions-heading" className="pt-0 sm:pt-0">
        <div className="rounded-(--radius-panel) bg-surface p-8 sm:p-14">
          <h2 id="regions-heading" className="text-3xl font-medium tracking-tight sm:text-4xl">
            {where.title}
          </h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            {/* Alphabetical: "Auckland and Taupō". */}
            {regions.map((r) => r.name).sort().join(", ").replace(/, ([^,]*)$/, " and $1")}. {where.text}
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link href="/contact">
              {where.button} <ArrowRightIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Section>
    </>
  );
}
