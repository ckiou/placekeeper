import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { PhotoPlaceholder } from "@/components/site/photo-placeholder";
import { PropertyCard } from "@/components/site/property-card";
import { Container, Kicker, Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { howItWorks, properties, regions, testimonial } from "@/content/site";

const facts = [
  { value: "2", label: "regions, Taupō and Auckland, each with a local team" },
  { value: "7 days", label: "guest support, including holidays" },
  { value: "Monthly", label: "plain-English statements and payouts" },
];

export default function HomePage() {
  const featured = properties.filter((p) => p.featured);
  // Repeated so the scrolling band fills wide screens with only two regions.
  const regionLine = Array.from({ length: 5 }, () => regions.map((r) => `${r.name} ✦`).join(" ")).join(" ");

  return (
    <>
      {/* Hero */}
      <Container className="pt-16 sm:pt-28">
        <Kicker>Holiday-home management in Aotearoa</Kicker>
        <h1 className="mt-5 max-w-5xl text-5xl font-medium tracking-tighter text-balance sm:text-7xl sm:leading-[0.95] lg:text-8xl">
          Your place, <span className="pk-squiggle">looked after.</span>
        </h1>
        <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <p className="max-w-xl text-lg text-muted-foreground sm:text-xl">
            Listings, guests, cleaning and clear monthly statements, handled by a local team. You
            enjoy the income and your own summer week.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/appraisal">
                Get a free appraisal <ArrowRightIcon aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/properties">View properties</Link>
            </Button>
          </div>
        </div>
        <div className="relative mt-14">
          <PhotoPlaceholder
            tone="lake"
            caption="Photo: holiday home at golden hour, Taupō"
            className="aspect-[4/3] sm:aspect-[21/9]"
          />
          {/* Option D only: spinning sticker (decorative). */}
          <div aria-hidden="true" className="pk-d-only pk-sticker">
            <svg viewBox="0 0 120 120" className="pk-sticker-ring">
              <defs>
                <path id="pk-sticker-path" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
              </defs>
              <text fill="#FBF7F0" fontSize="10.5" fontWeight="700">
                <textPath href="#pk-sticker-path" textLength="270" lengthAdjust="spacing">
                  FREE APPRAISAL ✦ LOCAL TEAM ✦ NO LOCK-IN ✦
                </textPath>
              </text>
            </svg>
            <svg viewBox="0 0 24 24" width="30" height="30">
              <path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="#FF5B3A" />
            </svg>
          </div>
        </div>
      </Container>

      {/* Facts */}
      <Container>
        <ul className="grid gap-8 pt-14 sm:grid-cols-3">
          {facts.map((f) => (
            <li key={f.value} className="border-t pt-5">
              <p className="text-3xl font-medium tracking-tight">{f.value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{f.label}</p>
            </li>
          ))}
        </ul>
      </Container>

      {/* Option D only: scrolling band of region names (decorative; regions are listed below). */}
      <div aria-hidden="true" className="pk-d-only pk-marquee">
        <div className="pk-marquee-track">
          <span>{regionLine}</span>
          <span>{regionLine}</span>
        </div>
      </div>

      {/* How it works */}
      <Section aria-labelledby="how-heading">
        <SectionHeading id="how-heading" kicker="How it works">
          Three steps to a hands-off holiday home.
        </SectionHeading>
        <ol className="mt-14 grid gap-10 md:grid-cols-3">
          {howItWorks.map((step, i) => (
            <li key={step.title} className="border-t pt-6">
              <span className="pk-step-num text-sm text-muted-foreground tabular-nums">0{i + 1}</span>
              <h3 className="mt-3 text-xl font-medium tracking-tight">{step.title}</h3>
              <p className="mt-2 text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Featured properties */}
      <Section aria-labelledby="featured-heading" className="pt-0 sm:pt-0">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <SectionHeading id="featured-heading" kicker="Our properties">
            Places we look after.
          </SectionHeading>
          <Link
            href="/properties"
            className="inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
          >
            All properties <ArrowRightIcon aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <div className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => (
            <PropertyCard key={p.slug} property={p} />
          ))}
        </div>
      </Section>

      {/* Regions */}
      <Section aria-labelledby="regions-heading" className="pt-0 sm:pt-0">
        <SectionHeading id="regions-heading" kicker="Where we work">
          Local teams in Taupō and Auckland.
        </SectionHeading>
        <ul className="mt-12 divide-y border-y">
          {regions.map((r) => (
            <li key={r.name} className="grid gap-1 py-6 sm:grid-cols-[1fr_1.4fr] sm:items-baseline sm:gap-8">
              <h3 className="text-2xl font-medium tracking-tight">{r.name}</h3>
              <p className="text-muted-foreground">{r.blurb}</p>
            </li>
          ))}
        </ul>
      </Section>

      {/* Testimonial */}
      <Section aria-label="What owners say" className="pt-0 sm:pt-0">
        <figure className="max-w-4xl">
          <blockquote className="text-3xl font-medium tracking-tight text-balance sm:text-5xl sm:leading-[1.1]">
            &ldquo;{testimonial.quote}&rdquo;
          </blockquote>
          <figcaption className="mt-6 text-sm text-muted-foreground">
            {testimonial.name} · {testimonial.detail}
          </figcaption>
        </figure>
      </Section>

      {/* CTA */}
      <Container className="pb-20 sm:pb-28">
        <div data-panel="feature" className="flex flex-col items-start gap-8 rounded-(--radius-panel) bg-surface p-8 sm:p-14 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="max-w-xl text-3xl font-medium tracking-tight text-balance sm:text-5xl sm:leading-[1.05]">
              What could your place earn?
            </h2>
            <p className="mt-4 max-w-md text-muted-foreground">
              A free, no-obligation rental appraisal from someone who knows your area.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/appraisal">
              Get a free appraisal <ArrowRightIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Container>
    </>
  );
}
