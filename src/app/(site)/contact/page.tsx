import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { PageHeader, Section } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { regions, site } from "@/content/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Place Keeper about managing your holiday home.",
};

export default function ContactPage() {
  const { contact } = site;
  const rows = [
    {
      label: "Email",
      value: (
        <a href={`mailto:${contact.email}`} className="underline-offset-4 hover:underline">
          {contact.email}
        </a>
      ),
    },
    {
      label: "Phone",
      value: (
        <a href={contact.phoneHref} className="underline-offset-4 hover:underline">
          {contact.phone}
        </a>
      ),
    },
    { label: "Hours", value: contact.hours },
    { label: "Regions", value: regions.map((r) => r.name).join(" · ") },
  ];

  return (
    <>
      <PageHeader
        kicker="Contact"
        title="Talk to a local."
        intro="Questions about managing your holiday home? Call, email, or ask for a free rental appraisal."
      />
      <Section aria-label="Contact details" className="pt-14 sm:pt-20">
        <dl className="divide-y border-y">
          {rows.map((r) => (
            <div key={r.label} className="grid gap-1 py-6 sm:grid-cols-[12rem_1fr] sm:gap-8">
              <dt className="text-sm text-muted-foreground">{r.label}</dt>
              <dd className="text-lg sm:text-xl">{r.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">
          Preview note: the email address and phone number are placeholders.
        </p>

        <div className="mt-16 flex flex-col items-start gap-8 rounded-(--radius-panel) bg-surface p-8 sm:p-14 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-3xl font-medium tracking-tight sm:text-4xl">
              Thinking of renting out your place?
            </h2>
            <p className="mt-4 max-w-md text-muted-foreground">
              Tell us about your property and we&apos;ll come back within two working days with a
              realistic estimate.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/appraisal">
              Get a free appraisal <ArrowRightIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Section>
    </>
  );
}
