import { ArrowUpRightIcon } from "lucide-react";

import type { SampleProperty } from "@/content/site";
import { PhotoPlaceholder } from "./photo-placeholder";

function BookingLink({ href, label, property }: { href: string; label: string; property: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-10 items-center gap-1.5 rounded-(--radius-button) border border-input px-4 text-sm font-medium transition-colors hover:border-foreground"
    >
      {label}
      <ArrowUpRightIcon aria-hidden="true" className="size-4" />
      <span className="sr-only">: {property} (opens in a new tab)</span>
    </a>
  );
}

export function PropertyCard({ property }: { property: SampleProperty }) {
  const p = property;
  return (
    <article className="flex flex-col">
      <PhotoPlaceholder tone={p.tone} caption={p.photoCaption} className="aspect-[4/3] lg:aspect-[4/5]" />
      <div className="mt-5 flex flex-1 flex-col">
        <p className="text-sm text-muted-foreground">{p.location}</p>
        <h3 className="mt-1 text-xl font-medium tracking-tight">{p.name}</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Sleeps {p.sleeps} · {p.bedrooms} bedrooms · {p.bathrooms}{" "}
          {p.bathrooms === 1 ? "bathroom" : "bathrooms"}
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <BookingLink href={p.airbnbUrl} label="Book on Airbnb" property={p.name} />
          <BookingLink href={p.bookabachUrl} label="Book on Bookabach" property={p.name} />
        </div>
      </div>
    </article>
  );
}
