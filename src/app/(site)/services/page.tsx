import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { PageHeader, Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { shortTermServices } from "@/content/site";

export const metadata: Metadata = {
  title: "Services",
  description: "Full-service short-term rental management for holiday homes in New Zealand.",
};

export default function ServicesPage() {
  return (
    <>
      <PageHeader
        kicker="Services"
        title="Everything your holiday home needs."
        intro="One local team looks after your listings, guests, cleaning and money, so you don't have to juggle five different people."
      />

      <Section aria-labelledby="str-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading id="str-heading" kicker="Available now">
            Short-term rental management
          </SectionHeading>
          <p className="max-w-sm text-muted-foreground">
            For baches, holiday homes and apartments on Airbnb and Bookabach.
          </p>
        </div>
        <ol className="mt-12 divide-y border-y">
          {shortTermServices.map((s, i) => (
            <li
              key={s.title}
              className="grid gap-2 py-8 sm:grid-cols-[4rem_1fr_1.4fr] sm:items-baseline sm:gap-8"
            >
              <span className="text-sm text-muted-foreground tabular-nums">0{i + 1}</span>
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
            Coming soon
          </p>
          <h2 id="ltr-heading" className="mt-6 text-3xl font-medium tracking-tight sm:text-5xl">
            Long-term rental management
          </h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            Tenant finding, bond lodgement, rent collection, routine inspections and Healthy Homes
            compliance, all in the same owner portal. Register your interest and we&apos;ll be in
            touch when it launches.
          </p>
          <Button asChild size="lg" variant="outline" className="mt-8 bg-background">
            <Link href="/appraisal?use=long-term-rental">
              Register your interest <ArrowRightIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Section>
    </>
  );
}
