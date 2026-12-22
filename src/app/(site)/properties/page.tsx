import type { Metadata } from "next";

import { NoPropertiesYet, PropertyCard } from "@/components/site/property-card";
import { PageHeader, Section } from "@/components/site/section";
import { getListedProperties } from "@/lib/properties/get-public";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Our properties",
  description:
    "Holiday homes in Auckland and Taupō managed by PlaceKeeper. Book your stay on Airbnb or Bookabach.",
  path: "/properties",
});

export default async function PropertiesPage() {
  const properties = await getListedProperties();
  return (
    <>
      <PageHeader
        kicker="Our properties"
        title="Stay somewhere looked after."
        intro="Every home is cleaned, checked and cared for by our local team. Book through Airbnb or Bookabach."
      />
      <Section aria-label="Properties" className="pt-14 sm:pt-20">
        {properties.length === 0 ? (
          <NoPropertiesYet />
        ) : (
          <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2">
            {properties.map((p) => (
              <PropertyCard key={p.slug} property={p} />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
