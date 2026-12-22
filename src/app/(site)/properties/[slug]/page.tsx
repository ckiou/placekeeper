import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "lucide-react";

import { BookingLink, propertySize } from "@/components/site/property-card";
import { PropertyPhoto } from "@/components/site/property-photo";
import { Container } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { getListedProperties, getListedProperty } from "@/lib/properties/get-public";
import { defaultOgImage, openGraphDefaults } from "@/lib/seo";

/**
 * One page per property on the website. Listed properties are prerendered at build
 * time; ones listed later render on their first visit. Cache Components needs at least
 * one value, so with no properties yet a placeholder stands in (it shows "not found").
 */
export async function generateStaticParams() {
  const properties = await getListedProperties();
  return properties.length > 0 ? properties.map((p) => ({ slug: p.slug })) : [{ slug: "no-properties-yet" }];
}

export async function generateMetadata({ params }: PageProps<"/properties/[slug]">): Promise<Metadata> {
  const p = await getListedProperty((await params).slug);
  if (!p) return { title: "Property not found", robots: { index: false } };
  const title = `${p.name}, ${p.location}`;
  const description =
    p.summary ?? `A holiday home in ${p.location}, looked after by PlaceKeeper. ${propertySize(p)}.`.replace(/\. \.$/, ".");
  const path = `/properties/${p.slug}`;
  // The cover photo replaces the shared sharing picture.
  const images = p.cover ? [{ url: p.cover.url, alt: p.cover.alt }] : [defaultOgImage];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...openGraphDefaults, title, description, url: path, images },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PropertyPage({ params }: PageProps<"/properties/[slug]">) {
  // Read up front (allowed with generateStaticParams), so a missing or unlisted property
  // answers with a real 404.
  const p = await getListedProperty((await params).slug);
  if (!p) notFound();
  const size = propertySize(p);
  const [cover, ...rest] = p.photos;

  return (
    <Container className="pt-10 pb-24 sm:pt-16">
      <Link href="/properties" className="inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline">
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> All properties
      </Link>

      <header className="mt-8 max-w-3xl">
        <p className="text-sm font-semibold text-muted-foreground">{p.location}</p>
        <h1 className="mt-3 text-4xl font-medium tracking-tighter text-balance sm:text-6xl sm:leading-[1.02]">{p.name}</h1>
        {size && <p className="mt-4 text-lg text-muted-foreground">{size}</p>}
      </header>

      <div className="mt-10">
        <PropertyPhoto photo={cover ?? null} slug={p.slug} region={p.region} name={p.name} className="aspect-[16/10] max-h-[70vh]" priority />
        {rest.length > 0 && (
          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-label="More photos">
            {rest.map((photo) => (
              <li key={photo.url}>
                <PropertyPhoto photo={photo} slug={p.slug} region={p.region} name={p.name} className="aspect-[4/3]" />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_minmax(0,22rem)]">
        <div>
          {p.summary && <p className="text-xl leading-relaxed text-pretty">{p.summary}</p>}
          {p.highlights.length > 0 && (
            <>
              <h2 className="mt-10 text-2xl font-medium tracking-tight">Highlights</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {p.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2.5">
                    <CheckIcon aria-hidden="true" className="mt-1 size-4 shrink-0 text-brand" />
                    {h}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <aside aria-labelledby="book-heading" className="self-start rounded-(--radius-panel) border-2 border-foreground bg-card p-6">
          <h2 id="book-heading" className="text-xl font-medium tracking-tight">
            Book your stay
          </h2>
          {p.links.length > 0 ? (
            <>
              <p className="mt-2 text-sm text-muted-foreground">Check dates and book through:</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {p.links.map((l) => (
                  <BookingLink key={l.channel} href={l.url} label={l.label} property={p.name} />
                ))}
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Booking links are coming soon.</p>
          )}
        </aside>
      </div>

      <div data-panel="feature" className="mt-20 rounded-(--radius-panel) p-8 sm:p-12">
        <p className="max-w-xl text-2xl font-medium tracking-tight text-balance sm:text-3xl">
          Own a holiday home in Taupō or Auckland? We&apos;ll look after it like this one.
        </p>
        <Button asChild className="mt-6">
          <Link href="/appraisal">
            Get a free rental appraisal <ArrowRightIcon aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </Container>
  );
}
