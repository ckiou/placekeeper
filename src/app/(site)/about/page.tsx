import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { PhotoPlaceholder } from "@/components/site/photo-placeholder";
import { Container, PageHeader, Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { regions, values } from "@/content/site";

export const metadata: Metadata = {
  title: "About",
  description: "Place Keeper is a local holiday-home management company in New Zealand.",
};

export default function AboutPage() {
  return (
    <>
      <PageHeader
        kicker="About us"
        title="We live here too."
        intro="Holiday homes are best looked after by people who live nearby and answer their phone. That's the whole idea."
      />

      <Container className="pt-14 sm:pt-20">
        <PhotoPlaceholder
          tone="sand"
          caption="Photo: the Place Keeper team on a Coromandel beach"
          className="aspect-[4/3] sm:aspect-[21/9]"
        />
      </Container>

      <Section aria-labelledby="story-heading">
        <div className="grid gap-10 lg:grid-cols-2">
          <SectionHeading id="story-heading" kicker="Our story">
            Cared for, not just listed.
          </SectionHeading>
          <div className="space-y-5 text-lg text-muted-foreground lg:pt-9">
            <p>
              Many owners we talk to have tried managing guests themselves, or used a big agency
              where they never spoke to the same person twice. We wanted something in between: a
              small, local team with the systems of a much bigger operation.
            </p>
            <p>
              We handle the listings, guests, cleaning and maintenance. You get an online portal and
              a clear monthly statement showing exactly what your place earned, what it cost and
              what GST applies.
            </p>
          </div>
        </div>
      </Section>

      <Section aria-labelledby="values-heading" className="pt-0 sm:pt-0">
        <SectionHeading id="values-heading" kicker="What we stand for">
          Our values
        </SectionHeading>
        <ul className="mt-12 grid gap-10 md:grid-cols-3">
          {values.map((v) => (
            <li key={v.title} className="border-t pt-6">
              <h3 className="text-xl font-medium tracking-tight">{v.title}</h3>
              <p className="mt-2 text-muted-foreground">{v.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section aria-labelledby="regions-heading" className="pt-0 sm:pt-0">
        <div className="rounded-(--radius-panel) bg-surface p-8 sm:p-14">
          <h2 id="regions-heading" className="text-3xl font-medium tracking-tight sm:text-4xl">
            Where we work
          </h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            {regions.map((r) => r.name).join(", ").replace(/, ([^,]*)$/, " and $1")}. Not on the
            list? Ask us anyway: we&apos;re growing.
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link href="/contact">
              Get in touch <ArrowRightIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Section>
    </>
  );
}
