import Link from "next/link";
import { ArrowRightIcon, CheckIcon } from "lucide-react";

import { EstimateCard } from "@/components/site/estimate-card";
import { HeroIllustration } from "@/components/site/hero-illustration";
import { PropertyCard } from "@/components/site/property-card";
import { Container, Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import {
  comparison,
  howItWorks,
  promises,
  properties,
  regions,
  serviceTiers,
} from "@/content/site";

const regionNames = regions.map((r) => r.name);
// Repeated so the scrolling band fills wide screens with only two regions.
const regionLine = Array.from({ length: 5 }, () => regionNames.map((n) => `${n} ✦`).join(" ")).join(" ");

export default function HomePage() {
  const featured = properties.filter((p) => p.featured);

  return (
    <>
      {/* Hero */}
      <Container className="grid items-start gap-14 pt-12 pb-16 sm:pt-16 lg:grid-cols-[1.15fr_0.85fr] lg:pb-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-foreground bg-card px-3.5 py-1.5 text-sm font-semibold text-card-foreground">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
            Holiday-home management in Aotearoa
          </p>
          <h1 className="mt-6 text-5xl leading-[0.95] font-medium tracking-tighter sm:text-7xl xl:text-8xl">
            Your place,
            <br />
            <span className="pk-squiggle">looked after.</span>
          </h1>
          <p className="mt-8 max-w-lg text-lg text-muted-foreground sm:text-xl">
            Listings, guests, cleaning and clear monthly statements, handled by a local team in your
            area. You get the income and your own summer week.
          </p>
          <ul aria-label="Our promises" className="mt-6 flex flex-wrap gap-2">
            {promises.map((p) => (
              <li key={p} className="rounded-full bg-secondary px-3.5 py-2 text-sm font-semibold text-secondary-foreground">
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
        <SectionHeading id="how-heading" kicker="How it works">
          Three steps. Zero hassle.
        </SectionHeading>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {howItWorks.map((step, i) => (
            <li key={step.title} className="border-t-2 border-foreground pt-5">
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
          <SectionHeading id="services-heading" kicker="Services">
            Pick your level of help.
          </SectionHeading>
          <div className="mt-12 grid gap-7 md:grid-cols-2">
            {serviceTiers.map((t) => (
              <article
                key={t.name}
                data-panel={t.featured ? "feature" : undefined}
                className="relative rounded-(--radius-panel) border bg-card p-8 text-card-foreground sm:p-9"
              >
                {t.featured && (
                  <p className="absolute -top-4 right-6 rotate-3 rounded-full border-2 border-[#121212] bg-primary px-3.5 py-1.5 text-sm font-bold text-primary-foreground">
                    Most owners choose this
                  </p>
                )}
                <h3 className="text-3xl font-medium tracking-tight">{t.name}</h3>
                <p className="mt-2 text-muted-foreground">{t.summary}</p>
                <p className="mt-6 text-4xl font-semibold tracking-tight">
                  {t.fee}
                  <span className="text-base font-normal text-muted-foreground"> of booking income</span>
                </p>
                <ul className="mt-6 grid gap-2.5">
                  {t.includes.map((item) => (
                    <li key={item} className="flex gap-2.5">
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
        <SectionHeading id="compare-heading" kicker="Why us">
          Local care, without the guesswork.
        </SectionHeading>
        <div className="mt-12 overflow-x-auto">
          <table className="w-full min-w-[620px] border-separate border-spacing-0 overflow-hidden rounded-(--radius-panel) border bg-card text-card-foreground [&_tbody_tr:last-child>*]:border-b-0">
            <caption className="sr-only">How PlaceKeeper compares with a big agency and doing it yourself</caption>
            <thead>
              <tr>
                <td className="w-2/5 border-b-2 border-foreground" />
                {comparison.columns.map((c, i) => (
                  <th
                    key={c}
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
              {comparison.rows.map((row) => (
                <tr key={row.label}>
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
            <SectionHeading id="stays-heading" kicker="Our stays">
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
              What could your place earn?
            </h2>
            <p className="mt-4 max-w-md text-muted-foreground">
              A free, no-obligation appraisal from someone who knows your area.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/appraisal">
              Get my free appraisal <ArrowRightIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Container>
    </>
  );
}
