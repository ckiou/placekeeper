import type { Metadata } from "next";
import Link from "next/link";
import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";

import { PageHeader, Section } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { regions, site } from "@/content/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Place Keeper about managing your holiday home.",
};

export default function ContactPage() {
  const { contact } = site;
  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="Talk to a local"
        intro="Questions about managing your holiday home? Call, email or ask for a free rental appraisal."
      />
      <Section aria-label="Contact details">
        <div className="grid gap-10 lg:grid-cols-2">
          <ul className="space-y-6">
            <li className="flex gap-4">
              <MailIcon aria-hidden="true" className="mt-1 size-5 shrink-0 text-primary" />
              <div>
                <h2 className="font-semibold">Email</h2>
                <a href={`mailto:${contact.email}`} className="text-primary underline underline-offset-4">
                  {contact.email}
                </a>
              </div>
            </li>
            <li className="flex gap-4">
              <PhoneIcon aria-hidden="true" className="mt-1 size-5 shrink-0 text-primary" />
              <div>
                <h2 className="font-semibold">Phone</h2>
                <a href={contact.phoneHref} className="text-primary underline underline-offset-4">
                  {contact.phone}
                </a>
              </div>
            </li>
            <li className="flex gap-4">
              <ClockIcon aria-hidden="true" className="mt-1 size-5 shrink-0 text-primary" />
              <div>
                <h2 className="font-semibold">Hours</h2>
                <p className="text-muted-foreground">{contact.hours}</p>
              </div>
            </li>
            <li className="flex gap-4">
              <MapPinIcon aria-hidden="true" className="mt-1 size-5 shrink-0 text-primary" />
              <div>
                <h2 className="font-semibold">Regions</h2>
                <p className="text-muted-foreground">{regions.map((r) => r.name).join(" · ")}</p>
              </div>
            </li>
          </ul>
          <div className="rounded-2xl bg-sand p-6 sm:p-8">
            <h2 className="text-2xl font-semibold tracking-tight">Thinking of renting out your place?</h2>
            <p className="mt-3 text-muted-foreground">
              Tell us a little about your property and we&apos;ll come back within two working days
              with a realistic estimate of what it could earn.
            </p>
            <Button asChild size="lg" className="mt-6">
              <Link href="/appraisal">Get a free rental appraisal</Link>
            </Button>
          </div>
        </div>
        <p className="mt-10 text-sm text-muted-foreground">
          Preview note: the email address and phone number above are placeholders.
        </p>
      </Section>
    </>
  );
}
