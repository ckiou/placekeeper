import type { Metadata } from "next";

import { PropertyCard } from "@/components/site/property-card";
import { PageHeader, Section } from "@/components/site/section";
import { properties } from "@/content/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Our properties",
  description:
    "Holiday homes in Taupō and Auckland managed by PlaceKeeper. Book your stay on Airbnb or Bookabach.",
  path: "/properties",
});

export default function PropertiesPage() {
  return (
    <>
      <PageHeader
        kicker="Our properties"
        title="Stay somewhere looked after."
        intro="Every home is cleaned, checked and cared for by our local team. Book through Airbnb or Bookabach."
      />
      <Section aria-label="Properties" className="pt-14 sm:pt-20">
        <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2">
          {properties.map((p) => (
            <PropertyCard key={p.slug} property={p} />
          ))}
        </div>
      </Section>
    </>
  );
}
