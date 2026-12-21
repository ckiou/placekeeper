import Link from "next/link";

import { nav, regions, site } from "@/content/site";
import { getSiteSettings } from "@/lib/content/get-content";
import { BuildInfo } from "./build-info";
import { Container } from "./section";
import { Wordmark } from "./site-header";

export async function SiteFooter() {
  const settings = await getSiteSettings();
  return (
    <footer className="border-t">
      <Container className="grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">{settings.tagline}</p>
        </div>
        <nav aria-label="Footer">
          <h2 className="text-sm font-medium">Explore</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-foreground">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/appraisal" className="hover:text-foreground">
                Free rental appraisal
              </Link>
            </li>
          </ul>
        </nav>
        <div>
          <h2 className="text-sm font-medium">Regions</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            {regions.map((r) => (
              <li key={r.name}>{r.name}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-medium">Contact</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            <li>
              <a href={`mailto:${settings.contactEmail}`} className="hover:text-foreground">
                {settings.contactEmail}
              </a>
            </li>
            <li>
              <a href={settings.phoneHref} className="hover:text-foreground">
                {settings.contactPhone}
              </a>
            </li>
          </ul>
        </div>
      </Container>
      <div className="border-t">
        <Container className="flex flex-col gap-2 py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <div className="grid gap-1">
            <p>© {site.name}. Website preview, sample content only.</p>
            <BuildInfo />
          </div>
          <ul className="flex gap-4">
            <li>
              <Link href="/privacy" className="hover:text-foreground">
                Privacy policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-foreground">
                Terms of use
              </Link>
            </li>
          </ul>
        </Container>
      </div>
    </footer>
  );
}
