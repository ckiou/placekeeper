import { BathIcon, BedDoubleIcon, ExternalLinkIcon, UsersIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SampleProperty } from "@/content/site";
import { PhotoPlaceholder } from "./photo-placeholder";

export function PropertyCard({ property }: { property: SampleProperty }) {
  const p = property;
  return (
    <article className="@container flex flex-col overflow-hidden rounded-xl border bg-white">
      <PhotoPlaceholder tone={p.tone} caption={p.photoCaption} className="aspect-[4/3]" />
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <p className="text-sm text-muted-foreground">{p.location}</p>
          <h3 className="mt-1 text-xl font-semibold">{p.name}</h3>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <UsersIcon aria-hidden="true" className="size-4" /> Sleeps {p.sleeps}
          </li>
          <li className="flex items-center gap-1.5">
            <BedDoubleIcon aria-hidden="true" className="size-4" /> {p.bedrooms} bedrooms
          </li>
          <li className="flex items-center gap-1.5">
            <BathIcon aria-hidden="true" className="size-4" /> {p.bathrooms}{" "}
            {p.bathrooms === 1 ? "bathroom" : "bathrooms"}
          </li>
        </ul>
        <p className="text-[0.95rem] leading-relaxed">{p.summary}</p>
        <ul className="flex flex-wrap gap-2" aria-label="Highlights">
          {p.highlights.map((h) => (
            <li key={h}>
              <Badge variant="secondary" className="font-normal">
                {h}
              </Badge>
            </li>
          ))}
        </ul>
        <div className="mt-auto grid grid-cols-1 gap-2 pt-2 @sm:grid-cols-2">
          <Button asChild>
            <a href={p.airbnbUrl} target="_blank" rel="noopener noreferrer">
              Book on Airbnb
              <ExternalLinkIcon aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={p.bookabachUrl} target="_blank" rel="noopener noreferrer">
              Book on Bookabach
              <ExternalLinkIcon aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </Button>
        </div>
      </div>
    </article>
  );
}
