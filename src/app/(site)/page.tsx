import Link from "next/link";
import { ArrowRightIcon, MapPinIcon } from "lucide-react";

import { PhotoPlaceholder } from "@/components/site/photo-placeholder";
import { PropertyCard } from "@/components/site/property-card";
import { Eyebrow, Section } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { howItWorks, properties, regions, testimonial } from "@/content/site";

export default function HomePage() {
  const featured = properties.filter((p) => p.featured);

  return (
    <>
      {/* Hero */}
      <section className="border-b bg-sand">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2">
          <div>
            <Eyebrow>Holiday-home management</Eyebrow>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
              Local holiday-home management, done properly.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              We look after your bach or holiday home from listing to linen, so it earns more and
              you worry less. Based in the regions we manage, with clear monthly statements you can
              check online.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/appraisal">
                  Get a free rental appraisal <ArrowRightIcon aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/services">How it works</Link>
              </Button>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">
              No lock-in contracts. Appraisals are free and there&apos;s no obligation.
            </p>
          </div>
          <PhotoPlaceholder
            tone="lake"
            caption="Photo: holiday home at golden hour, Taupō"
            className="aspect-[4/3] rounded-2xl lg:aspect-[5/4]"
          />
        </div>
      </section>

      {/* How it works */}
      <Section aria-labelledby="how-heading">
        <Eyebrow>How it works</Eyebrow>
        <h2 id="how-heading" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Three steps to a hands-off holiday home
        </h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {howItWorks.map((step, i) => (
            <li key={step.title} className="rounded-xl border p-6">
              <span className="grid size-10 place-items-center rounded-full bg-accent text-base font-semibold text-accent-foreground">
                {i + 1}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Featured properties */}
      <Section tone="sand" aria-labelledby="featured-heading">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Eyebrow>Our properties</Eyebrow>
            <h2 id="featured-heading" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Places we look after
            </h2>
          </div>
          <Link
            href="/properties"
            className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
          >
            See all properties <ArrowRightIcon aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => (
            <PropertyCard key={p.slug} property={p} />
          ))}
        </div>
      </Section>

      {/* Regions */}
      <Section aria-labelledby="regions-heading">
        <Eyebrow>Where we work</Eyebrow>
        <h2 id="regions-heading" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Local teams in five holiday regions
        </h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {regions.map((r) => (
            <li key={r.name} className="rounded-xl border p-5">
              <MapPinIcon aria-hidden="true" className="size-5 text-coral" />
              <h3 className="mt-3 font-semibold">{r.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{r.blurb}</p>
            </li>
          ))}
        </ul>
      </Section>

      {/* Testimonial */}
      <Section tone="sand" aria-label="What owners say">
        <figure className="mx-auto max-w-3xl text-center">
          <blockquote className="text-2xl font-medium tracking-tight text-balance sm:text-3xl">
            &ldquo;{testimonial.quote}&rdquo;
          </blockquote>
          <figcaption className="mt-6 text-muted-foreground">
            {testimonial.name}, {testimonial.detail}
          </figcaption>
        </figure>
      </Section>

      {/* CTA */}
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">What could your place earn?</h2>
            <p className="mt-2 max-w-xl text-primary-foreground/90">
              Get a free, no-obligation rental appraisal from someone who knows your area.
            </p>
          </div>
          <Button asChild size="lg" variant="secondary">
            <Link href="/appraisal">
              Get a free appraisal <ArrowRightIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
