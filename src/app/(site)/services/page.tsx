import type { Metadata } from "next";
import Link from "next/link";
import { CheckIcon } from "lucide-react";

import { PageHeader, Section } from "@/components/site/section";
import { Badge } from "@/components/ui/badge";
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
        eyebrow="Services"
        title="Everything your holiday home needs, handled locally"
        intro="One team looks after your listings, guests, cleaning and money, so you don't have to juggle five different people."
      />

      <Section aria-labelledby="str-heading">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="str-heading" className="text-3xl font-semibold tracking-tight">
            Short-term rental management
          </h2>
          <Badge>Available now</Badge>
        </div>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          For baches, holiday homes and apartments listed on Airbnb and Bookabach.
        </p>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shortTermServices.map((s) => (
            <li key={s.title} className="rounded-xl border p-6">
              <CheckIcon aria-hidden="true" className="size-5 text-primary" />
              <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="sand" aria-labelledby="ltr-heading">
        <div className="rounded-2xl border border-dashed border-input bg-white p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="ltr-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Long-term rental management
            </h2>
            <Badge variant="outline">Coming soon</Badge>
          </div>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            We&apos;re adding long-term tenancies: tenant finding, bond lodgement, rent collection,
            routine inspections and Healthy Homes compliance, all in the same owner portal. Register
            your interest and we&apos;ll be in touch when it launches.
          </p>
          <Button asChild className="mt-6" variant="outline">
            <Link href="/appraisal?use=long-term-rental">Register your interest</Link>
          </Button>
        </div>
      </Section>
    </>
  );
}
