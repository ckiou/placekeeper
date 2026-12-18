import Link from "next/link";

import { nav, regions, site } from "@/content/site";

export function SiteFooter() {
  return (
    <footer className="bg-ink text-slate-200">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-1">
          <p className="text-lg font-semibold text-white">{site.name}</p>
          <p className="mt-2 text-sm text-slate-300">{site.tagline}</p>
        </div>
        <nav aria-label="Footer">
          <h2 className="text-sm font-semibold text-white">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-white hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/appraisal" className="hover:text-white hover:underline">
                Get a rental appraisal
              </Link>
            </li>
          </ul>
        </nav>
        <div>
          <h2 className="text-sm font-semibold text-white">Where we work</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {regions.map((r) => (
              <li key={r.name}>{r.name}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">Contact</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a href={`mailto:${site.contact.email}`} className="hover:text-white hover:underline">
                {site.contact.email}
              </a>
            </li>
            <li>
              <a href={site.contact.phoneHref} className="hover:text-white hover:underline">
                {site.contact.phone}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-slate-300 sm:flex-row sm:justify-between sm:px-6">
          <p>© {site.name}. Website preview: sample content only.</p>
          <p>Privacy policy and terms of use: coming soon</p>
        </div>
      </div>
    </footer>
  );
}
