import { describe, expect, it } from "vitest";

import { buildRobots, buildSitemap, isIndexingEnabled, pageMetadata } from "./seo";

describe("search engine switch", () => {
  it("is off unless SITE_INDEXING is exactly 'on'", () => {
    expect(isIndexingEnabled({})).toBe(false);
    expect(isIndexingEnabled({ SITE_INDEXING: "true" })).toBe(false);
    expect(isIndexingEnabled({ SITE_INDEXING: "on" })).toBe(true);
  });
});

describe("robots.txt", () => {
  it("blocks everything before launch, with no sitemap", () => {
    expect(buildRobots(false, "https://placekeeper.test")).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  });

  it("after launch, allows the website but never the portals, logins or auth links", () => {
    const robots = buildRobots(true, "https://placekeeper.test");
    expect(robots.sitemap).toBe("https://placekeeper.test/sitemap.xml");
    const rules = Array.isArray(robots.rules) ? robots.rules[0] : robots.rules;
    expect(rules.allow).toBe("/");
    for (const path of ["/admin", "/admin/", "/portal", "/portal/", "/login", "/auth/"]) {
      expect(rules.disallow).toContain(path);
    }
  });
});

describe("sitemap", () => {
  const sitemap = buildSitemap(
    "https://placekeeper.test",
    [{ slug: "taupo-holiday-rental-guide", publishedAt: "2026-12-01T00:00:00.000Z" }],
    [{ slug: "acacia-bay-lakefront" }],
  );
  const urls = sitemap.map((e) => e.url);

  it("lists the public pages and the published guides", () => {
    expect(urls).toContain("https://placekeeper.test");
    expect(urls).toContain("https://placekeeper.test/appraisal");
    expect(urls).toContain("https://placekeeper.test/privacy");
    expect(sitemap.find((e) => e.url.endsWith("/guides/taupo-holiday-rental-guide"))?.lastModified).toBe(
      "2026-12-01T00:00:00.000Z",
    );
  });

  it("lists each property on the website", () => {
    expect(urls).toContain("https://placekeeper.test/properties/acacia-bay-lakefront");
  });

  it("leaves out logins, portals and previews", () => {
    expect(urls.some((u) => /\/(admin|portal|login|auth)/.test(u))).toBe(false);
  });
});

describe("page metadata", () => {
  it("sets the canonical address and matching social card text", () => {
    const meta = pageMetadata({ title: "Services", description: "What we do.", path: "/services" });
    expect(meta.alternates?.canonical).toBe("/services");
    expect(meta.openGraph).toMatchObject({ title: "Services | PlaceKeeper", description: "What we do.", url: "/services", locale: "en_NZ" });
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", title: "Services | PlaceKeeper" });
    // Named explicitly: a page's own openGraph would otherwise drop the shared image.
    expect(meta.openGraph?.images).toEqual([expect.objectContaining({ url: "/opengraph-image", width: 1200 })]);
  });

  it("uses the site name and tagline for the home page", () => {
    expect(pageMetadata({ description: "Home.", path: "/" }).openGraph?.title).toMatch(/^PlaceKeeper \| /);
  });
});
