import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon } from "lucide-react";

import { EstimateCard } from "@/components/site/estimate-card";
import { HeroIllustration } from "@/components/site/hero-illustration";
import { NoPropertiesYet, PropertyCard } from "@/components/site/property-card";
import { Container, Section, SectionHeading } from "@/components/site/section";
import { LocalBusinessJsonLd } from "@/components/site/local-business-json-ld";
import { Button } from "@/components/ui/button";
import { regions } from "@/content/site";
import { getPageContent } from "@/lib/content/get-content";
import { getListedProperties } from "@/lib/properties/get-public";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  description:
    "Local holiday-home management in Taupō and Auckland, including Waiheke Island. Listings, guests, cleaning and clear monthly statements.",
  path: "/",
});

const regionNames = regions.map((r) => r.name);
// Repeated so the scrolling band fills wide screens with only two regions.
const regionLine = Array.from({ length: 5 }, () => regionNames.map((n) => `${n} ✦`).join(" ")).join(" ");

export default async function HomePage() {
  const [{ hero, promises, how_it_works, services, comparison, stays, cta }, properties] = await Promise.all([
    getPageContent("home"),
    getListedProperties(),
  ]);
  // Featured properties first; up to three.
  const featured = [...properties.filter((p) => p.featured), ...properties.filter((p) => !p.featured)].slice(0, 3);

  return (
    <>
      <LocalBusinessJsonLd />
      {/* Hero */}
      <Container className="grid items-start gap-14 pt-12 pb-16 sm:pt-16 lg:grid-cols-[1.15fr_0.85fr] lg:pb-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-foreground bg-card px-3.5 py-1.5 text-sm font-semibold text-card-foreground">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
            {hero.kicker}
          </p>
          <h1 className="mt-6 text-5xl leading-[0.95] font-medium tracking-tighter sm:text-7xl xl:text-8xl">
            {hero.headline}
            <br />
            <span className="pk-squiggle">{hero.highlight}</span>
          </h1>
          <p className="mt-8 max-w-lg text-lg text-muted-foreground sm:text-xl">
            {hero.intro}
          </p>
          <ul aria-label="Our promises" className="mt-6 flex flex-wrap gap-2">
            {promises.items.map((p, i) => (
              <li key={i} className="rounded-full bg-secondary px-3.5 py-2 text-sm font-semibold text-secondary-foreground">
                {p}
              </li>
            ))}
          </ul>
          <EstimateCard />
        </div>
        <HeroIllustration />
      </Container>

      {/* Regions band */}
      <div className="pk-marquee">
        <p className="sr-only">Regions we cover: {regionNames.join(" and ")}.</p>
        <div aria-hidden="true" className="pk-marquee-track">
          <span>{regionLine}</span>
          <span>{regionLine}</span>
        </div>
      </div>

      {/* How it works */}
      <Section aria-labelledby="how-heading">
        <SectionHeading id="how-heading" kicker={how_it_works.kicker}>
          {how_it_works.title}
        </SectionHeading>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {how_it_works.steps.map((step, i) => (
            <li key={i} className="border-t-2 border-foreground pt-5">
              <span aria-hidden="true" className="pk-step-num text-7xl font-semibold tracking-tighter">
                0{i + 1}
              </span>
              <h3 className="pk-step-title mt-4 text-xl font-medium tracking-tight">
                <span className="sr-only">Step {i + 1}: </span>
                {step.title}
              </h3>
              <p className="mt-2 text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Services */}
      <section aria-labelledby="services-heading" className="border-y-2 border-foreground bg-surface py-20 sm:py-28">
        <Container>
          <SectionHeading id="services-heading" kicker={services.kicker}>
            {services.title}
          </SectionHeading>
          <div className="mt-12 grid gap-7 md:grid-cols-2">
            {services.tiers.map((t, i) => (
              <article
                key={i}
                data-panel={t.featured ? "feature" : undefined}
                className="relative rounded-(--radius-panel) border bg-card p-8 text-card-foreground sm:p-9"
              >
                {t.featured && (
                  <p className="absolute -top-4 right-6 rotate-3 rounded-full border-2 border-[#121212] bg-primary px-3.5 py-1.5 text-sm font-bold text-primary-foreground">
                    {services.featuredBadge}
                  </p>
                )}
                <h3 className="text-3xl font-medium tracking-tight">{t.name}</h3>
                <p className="mt-2 text-muted-foreground">{t.summary}</p>
                <p className="mt-6 text-4xl font-semibold tracking-tight">
                  {t.fee}
                  <span className="text-base font-normal text-muted-foreground"> {services.feeSuffix}</span>
                </p>
                <ul className="mt-6 grid gap-2.5">
                  {t.includes.map((item, j) => (
                    <li key={j} className="flex gap-2.5">
                      <CheckIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" strokeWidth={2.5} />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* Why us */}
      <Section aria-labelledby="compare-heading">
        <SectionHeading id="compare-heading" kicker={comparison.kicker}>
          {comparison.title}
        </SectionHeading>
        <div className="mt-12 overflow-x-auto">
          <table className="w-full min-w-[620px] border-separate border-spacing-0 overflow-hidden rounded-(--radius-panel) border bg-card text-card-foreground [&_tbody_tr:last-child>*]:border-b-0">
            <caption className="sr-only">
              How {comparison.columns[0]} compares with {comparison.columns[1]} and {comparison.columns[2]}
            </caption>
            <thead>
              <tr>
                <td className="w-2/5 border-b-2 border-foreground" />
                {comparison.columns.map((c, i) => (
                  <th
                    key={i}
                    scope="col"
                    className={
                      i === 0
                        ? "w-1/5 border-b-2 border-foreground bg-primary px-5 py-4 text-center font-bold text-primary-foreground"
                        : "w-1/5 border-b-2 border-foreground px-5 py-4 text-center font-medium text-muted-foreground"
                    }
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparison.rows.map((row, r) => (
                <tr key={r}>
                  <th scope="row" className="border-b px-5 py-4 text-left font-semibold">
                    {row.label}
                  </th>
                  {row.values.map((v, i) => (
                    <td
                      key={i}
                      className={
                        i === 0
                          ? "border-b bg-secondary px-5 py-4 text-center font-bold text-secondary-foreground"
                          : "border-b px-5 py-4 text-center text-muted-foreground"
                      }
                    >
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* Our stays */}
      <section aria-labelledby="stays-heading" className="border-t-2 border-foreground bg-card py-20 sm:py-28">
        <Container>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeading id="stays-heading" kicker={stays.kicker}>
              {stays.title}
            </SectionHeading>
            <Link
              href="/properties"
              className="inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
            >
              All properties <ArrowRightIcon aria-hidden="true" className="size-4" />
            </Link>
          </div>
          {featured.length === 0 ? (
            <div className="mt-12">
              <NoPropertiesYet />
            </div>
          ) : (
            <div className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((p) => (
                <PropertyCard key={p.slug} property={p} />
              ))}
            </div>
          )}
        </Container>
      </section>

      {/* Call to action */}
      <Container className="py-20 sm:py-28">
        <div
          data-panel="feature"
          className="flex flex-col items-start gap-8 rounded-(--radius-panel) bg-surface p-8 sm:p-14 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <h2 className="max-w-xl text-4xl font-medium tracking-tight text-balance sm:text-6xl sm:leading-[1]">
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
      </Container>
    </>
  );
}
