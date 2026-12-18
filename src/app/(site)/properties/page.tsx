import type { Metadata } from "next";

import { PropertyCard } from "@/components/site/property-card";
import { PageHeader, Section } from "@/components/site/section";
import { properties } from "@/content/site";

export const metadata: Metadata = {
  title: "Our properties",
  description: "Holiday homes managed by Place Keeper. Book directly on Airbnb or Bookabach.",
};

export default function PropertiesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Our properties"
        title="Stay somewhere looked after"
        intro="Every home here is cleaned, checked and cared for by our local team. Book through Airbnb or Bookabach."
      />
      <Section aria-label="Properties">
        <div className="grid gap-6 md:grid-cols-2">
          {properties.map((p) => (
            <PropertyCard key={p.slug} property={p} />
          ))}
        </div>
      </Section>
    </>
  );
}
