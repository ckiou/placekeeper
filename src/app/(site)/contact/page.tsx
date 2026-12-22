import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { PageHeader, Section } from "@/components/site/section";
import { LocalBusinessJsonLd } from "@/components/site/local-business-json-ld";
import { Button } from "@/components/ui/button";
import { regions } from "@/content/site";
import { getPageContent, getSiteSettings } from "@/lib/content/get-content";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description:
    "Talk to PlaceKeeper about managing your holiday home in Auckland (including Waiheke Island) or Taupō.",
  path: "/contact",
});

export default async function ContactPage() {
  const [{ intro, cta }, contact] = await Promise.all([getPageContent("contact"), getSiteSettings()]);
  const rows = [
    {
      label: "Email",
      value: (
        <a href={`mailto:${contact.contactEmail}`} className="underline-offset-4 hover:underline">
          {contact.contactEmail}
        </a>
      ),
    },
    {
      label: "Phone",
      value: (
        <a href={contact.phoneHref} className="underline-offset-4 hover:underline">
          {contact.contactPhone}
        </a>
      ),
    },
    { label: "Hours", value: contact.officeHours },
    { label: "Regions", value: regions.map((r) => r.name).join(" · ") },
  ];

  return (
    <>
      <LocalBusinessJsonLd />
      <PageHeader kicker={intro.kicker} title={intro.title} intro={intro.intro} />
      <Section aria-label="Contact details" className="pt-14 sm:pt-20">
        <dl className="divide-y border-y">
          {rows.map((r) => (
            <div key={r.label} className="grid gap-1 py-6 sm:grid-cols-[12rem_1fr] sm:gap-8">
              <dt className="text-sm text-muted-foreground">{r.label}</dt>
              <dd className="text-lg sm:text-xl">{r.value}</dd>
            </div>
          ))}
        </dl>
        {contact.isPlaceholder && (
          <p className="mt-4 text-xs text-muted-foreground">
            Preview note: the email address and phone number are placeholders.
          </p>
        )}

        <div className="mt-16 flex flex-col items-start gap-8 rounded-(--radius-panel) bg-surface p-8 sm:p-14 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-3xl font-medium tracking-tight sm:text-4xl">
              {cta.title}
            </h2>
            <p className="mt-4 max-w-md text-muted-foreground">{cta.text}</p>
          </div>
          <Button asChild size="lg">
            <Link href="/appraisal">
              {cta.button} <ArrowRightIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Section>
    </>
  );
}
