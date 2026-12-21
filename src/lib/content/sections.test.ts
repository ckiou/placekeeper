import { describe, expect, it } from "vitest";

import { getSectionDef, hasPlaceholder, isPageKey, pages, resolvePageContent, sections } from "./sections";

const allSections = Object.entries(sections).flatMap(([page, defs]) =>
  Object.keys(defs).map((key) => [page, key] as const),
);

describe("page sections", () => {
  it.each(allSections)("%s / %s: the original text passes its own rules", (page, key) => {
    const def = getSectionDef(page, key)!;
    expect(def.schema.safeParse(def.defaults).success).toBe(true);
  });

  it.each(allSections)("%s / %s: every form field matches a value in the original text", (page, key) => {
    const def = getSectionDef(page, key)!;
    for (const field of def.fields) {
      expect(def.defaults).toHaveProperty(field.name);
    }
  });

  it("every page in the editor list has sections", () => {
    expect(pages.map((p) => p.key).sort()).toEqual(Object.keys(sections).sort());
    expect(isPageKey("home")).toBe(true);
    expect(isPageKey("toString")).toBe(false);
    expect(getSectionDef("home", "constructor")).toBeNull();
  });

  it("rejects empty and over-long text", () => {
    const hero = sections.home.hero.schema;
    const ok = sections.home.hero.defaults;
    expect(hero.safeParse({ ...ok, headline: "   " }).success).toBe(false);
    expect(hero.safeParse({ ...ok, intro: "x".repeat(301) }).success).toBe(false);
    expect(hero.safeParse({ ...ok, headline: 42 }).success).toBe(false);
  });

  it("keeps list sizes within limits", () => {
    const steps = sections.home.how_it_works;
    expect(steps.schema.safeParse({ ...steps.defaults, steps: steps.defaults.steps.slice(0, 1) }).success).toBe(false);
    const table = sections.home.comparison;
    expect(table.schema.safeParse({ ...table.defaults, columns: ["A", "B"] }).success).toBe(false);
    const row = { label: "Row", values: ["Yes", "No"] };
    expect(table.schema.safeParse({ ...table.defaults, rows: [row] }).success).toBe(false);
  });

  it("drops fields that aren't in the schema", () => {
    const parsed = sections.home.cta.schema.parse({ ...sections.home.cta.defaults, script: "<script>" });
    expect(parsed).not.toHaveProperty("script");
  });
});

describe("resolvePageContent", () => {
  it("uses the original text when nothing is published", () => {
    expect(resolvePageContent("home", {}).hero).toEqual(sections.home.hero.defaults);
  });

  it("uses stored content that passes the rules", () => {
    const hero = { ...sections.home.hero.defaults, headline: "Kia ora," };
    expect(resolvePageContent("home", { hero }).hero.headline).toBe("Kia ora,");
  });

  it("falls back to the original text for content that no longer fits the rules", () => {
    const content = resolvePageContent("home", { hero: { headline: "" }, cta: null });
    expect(content.hero).toEqual(sections.home.hero.defaults);
    expect(content.cta).toEqual(sections.home.cta.defaults);
  });
});

describe("hasPlaceholder", () => {
  it("spots [PLACEHOLDER] text anywhere in a section", () => {
    expect(hasPlaceholder(sections.home.services.defaults)).toBe(true);
    expect(hasPlaceholder({ tiers: [{ fee: "18%" }] })).toBe(false);
    expect(hasPlaceholder({ text: "see [link](https://x)" })).toBe(false);
  });
});

describe("privacy policy and terms", () => {
  for (const page of ["privacy", "terms"] as const) {
    it(`${page}: the original text is valid and still flagged as a draft with placeholders`, () => {
      const def = getSectionDef(page, "body");
      expect(def?.schema.safeParse(def.defaults).success).toBe(true);
      expect(hasPlaceholder(def?.defaults)).toBe(true);
      expect(JSON.stringify(def?.defaults)).toContain("[BUSINESS LEGAL NAME]");
    });

    it(`${page}: the text is edited as Markdown`, () => {
      const def = getSectionDef(page, "body");
      expect(def?.fields.find((f) => f.name === "body")?.kind).toBe("markdown");
    });

    it(`${page}: rejects an empty text`, () => {
      expect(getSectionDef(page, "body")?.schema.safeParse({ lastUpdated: "21/12/2026", body: " " }).success).toBe(false);
    });
  }

  it("states the 7-day IP hash deletion the leads database job enforces", () => {
    const body = (getSectionDef("privacy", "body")?.defaults as { body: string }).body;
    expect(body).toContain("delete it after 7 days");
  });

  it("are listed in the CMS's pages", () => {
    expect(pages.map((p) => p.path)).toEqual(expect.arrayContaining(["/privacy", "/terms"]));
  });
});
