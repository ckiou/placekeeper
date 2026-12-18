import type { Metadata } from "next";
import Link from "next/link";

import { PhotoPlaceholder } from "@/components/site/photo-placeholder";
import { Eyebrow, PageHeader, Section } from "@/components/site/section";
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
        eyebrow="About us"
        title="We live here too"
        intro="Place Keeper started with a simple idea: holiday homes are best looked after by people who live nearby and answer their phone."
      />

      <Section aria-labelledby="story-heading">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <Eyebrow>Our story</Eyebrow>
            <h2 id="story-heading" className="mt-3 text-3xl font-semibold tracking-tight">
              Built for owners who want their place cared for, not just listed
            </h2>
            <div className="mt-5 space-y-4 text-muted-foreground">
              <p>
                Many owners we talk to have tried managing guests themselves, or used a big agency
                where they never spoke to the same person twice. We wanted something in between: a
                small, local team with the systems of a much bigger operation.
              </p>
              <p>
                We handle the listings, guests, cleaning and maintenance. You get an online portal
                and a clear monthly statement showing exactly what your place earned, what it cost
                and what GST applies.
              </p>
            </div>
          </div>
          <PhotoPlaceholder
            tone="sand"
            caption="Photo: the Place Keeper team on a Coromandel beach"
            className="aspect-[4/3] rounded-2xl"
          />
        </div>
      </Section>

      <Section tone="sand" aria-labelledby="values-heading">
        <Eyebrow>What we stand for</Eyebrow>
        <h2 id="values-heading" className="mt-3 text-3xl font-semibold tracking-tight">
          Our values
        </h2>
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {values.map((v) => (
            <li key={v.title} className="rounded-xl border bg-white p-6">
              <h3 className="text-lg font-semibold">{v.title}</h3>
              <p className="mt-2 text-muted-foreground">{v.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section aria-labelledby="regions-heading">
        <h2 id="regions-heading" className="text-2xl font-semibold tracking-tight">
          Where we work
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          {regions.map((r) => r.name).join(", ").replace(/, ([^,]*)$/, " and $1")}. Not on the
          list? Ask us anyway: we&apos;re growing.
        </p>
        <Button asChild className="mt-6">
          <Link href="/contact">Get in touch</Link>
        </Button>
      </Section>
    </>
  );
}
