import { ArrowUpRightIcon } from "lucide-react";

/** "View on Airbnb" links for a property's live listings. */
export function ListingLinks({ links, property }: { links: { channel: string; label: string; url: string }[]; property: string }) {
  if (links.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {links.map((l) => (
        <li key={l.channel}>
          <a
            href={l.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-brand underline underline-offset-4"
          >
            {l.label}
            <ArrowUpRightIcon aria-hidden="true" className="size-4" />
            <span className="sr-only">: {property} listing (opens in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
