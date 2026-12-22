import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";

import type { PublicProperty } from "@/lib/properties/get-public";
import { PropertyPhoto } from "./property-photo";

export function BookingLink({ href, label, property }: { href: string; label: string; property: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-10 items-center gap-1.5 rounded-(--radius-button) border border-input px-4 text-sm font-medium transition-colors hover:border-foreground"
    >
      Book on {label}
      <ArrowUpRightIcon aria-hidden="true" className="size-4" />
      <span className="sr-only">: {property} (opens in a new tab)</span>
    </a>
  );
}

/** "Sleeps 8 · 4 bedrooms · 2 bathrooms", leaving out what isn't known. */
export function propertySize(p: Pick<PublicProperty, "sleeps" | "bedrooms" | "bathrooms">): string {
  return [
    p.sleeps !== null && `Sleeps ${p.sleeps}`,
    p.bedrooms !== null && `${p.bedrooms} ${p.bedrooms === 1 ? "bedroom" : "bedrooms"}`,
    p.bathrooms !== null && `${p.bathrooms} ${p.bathrooms === 1 ? "bathroom" : "bathrooms"}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function PropertyCard({ property: p }: { property: PublicProperty }) {
  const size = propertySize(p);
  return (
    <article className="flex flex-col">
      <Link href={`/properties/${p.slug}`} tabIndex={-1} aria-hidden="true" className="block">
        <PropertyPhoto photo={p.cover} slug={p.slug} region={p.region} name={p.name} className="aspect-[4/3] lg:aspect-[4/5]" />
      </Link>
      <div className="mt-5 flex flex-1 flex-col">
        <p className="text-sm text-muted-foreground">{p.location}</p>
        <h3 className="mt-1 text-xl font-medium tracking-tight">
          <Link href={`/properties/${p.slug}`} className="underline-offset-4 hover:underline">
            {p.name}
          </Link>
        </h3>
        {size && <p className="mt-2 text-sm text-muted-foreground">{size}</p>}
        {p.links.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            {p.links.map((l) => (
              <BookingLink key={l.channel} href={l.url} label={l.label} property={p.name} />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

/** Shown when there are no properties on the website yet. */
export function NoPropertiesYet() {
  return (
    <div className="rounded-(--radius-panel) border-2 border-foreground bg-card p-8 sm:p-10">
      <p className="text-2xl font-medium tracking-tight">New places coming soon.</p>
      <p className="mt-2 text-muted-foreground">
        We&apos;re getting our first homes ready for guests. Own a holiday home in Taupō or Auckland?{" "}
        <Link href="/appraisal" className="font-medium text-brand underline underline-offset-4">
          Get a free rental appraisal
        </Link>
        .
      </p>
    </div>
  );
}
