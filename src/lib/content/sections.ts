import { z } from "zod";

import {
  comparison,
  howItWorks,
  promises,
  serviceTiers,
  shortTermServices,
  values,
} from "@/content/site";
import { privacyPolicyMarkdown, termsMarkdown } from "@/content/legal";

/**
 * The editable website content model, shared by the admin forms, the save and publish
 * actions, and the website itself. Each section has:
 *  - a Zod schema (what's allowed),
 *  - a default (today's text, used until the section is first published),
 *  - field descriptions that the admin editor turns into a form.
 */

const text = (max: number, label = "This") =>
  z.string().trim().min(1, `${label} can't be empty.`).max(max, `Keep it under ${max} characters.`);

const textList = (min: number, max: number, itemMax: number) =>
  z.array(text(itemMax)).min(min, `Add at least ${min}.`).max(max, `No more than ${max}.`);

const titleBody = z.object({ title: text(80, "The title"), body: text(400, "The text") });

const pageIntro = z.object({
  kicker: text(40, "The label"),
  title: text(80, "The heading"),
  intro: text(300, "The introduction"),
});

const callToAction = z.object({
  title: text(80, "The heading"),
  text: text(300, "The text"),
  button: text(40, "The button text"),
});

/* ---------- Field descriptions for the editor ---------- */

export type TextField = { kind: "text"; name: string; label: string; max: number; multiline?: boolean; hint?: string };
export type BooleanField = { kind: "boolean"; name: string; label: string };
export type TextListField = {
  kind: "textList";
  name: string;
  label: string;
  itemLabel: string;
  min: number;
  max: number;
  itemMax: number;
  /** Fixed-length lists (e.g. table columns) can't add or remove items. */
  fixed?: boolean;
};
export type ObjectListField = {
  kind: "objectList";
  name: string;
  label: string;
  itemLabel: string;
  min: number;
  max: number;
  fields: (TextField | BooleanField | TextListField)[];
};
/** Long text in Markdown, edited with a live preview. Raw HTML is never shown on the site. */
export type MarkdownField = { kind: "markdown"; name: string; label: string; max: number; hint?: string };
export type Field = TextField | BooleanField | TextListField | ObjectListField | MarkdownField;

const introFields: Field[] = [
  { kind: "text", name: "kicker", label: "Small label above the heading", max: 40 },
  { kind: "text", name: "title", label: "Heading", max: 80 },
  { kind: "text", name: "intro", label: "Introduction", max: 300, multiline: true },
];
const ctaFields: Field[] = [
  { kind: "text", name: "title", label: "Heading", max: 80 },
  { kind: "text", name: "text", label: "Text", max: 300, multiline: true },
  { kind: "text", name: "button", label: "Button text", max: 40 },
];

/** A legal page: when it last changed, and the text in Markdown. */
const legalBody = z.object({
  lastUpdated: text(40, "The date"),
  body: text(30000, "The text"),
});

const legalBodyFields: Field[] = [
  { kind: "text", name: "lastUpdated", label: "Last updated", max: 40, hint: "For example 21/12/2026. Change it whenever you change the text." },
  {
    kind: "markdown",
    name: "body",
    label: "Text",
    max: 30000,
    hint: "Markdown: ## Heading, **bold**, - list item, [link text](/contact).",
  },
];

/* ---------- Sections ---------- */

type SectionDef<S extends z.ZodType> = {
  label: string;
  description: string;
  schema: S;
  defaults: z.infer<S>;
  fields: Field[];
};

function section<S extends z.ZodType>(def: SectionDef<S>) {
  return def;
}

export const sections = {
  home: {
    hero: section({
      label: "Hero",
      description: "The big headline at the top of the home page.",
      schema: z.object({
        kicker: text(60, "The label"),
        headline: text(40, "The headline"),
        highlight: text(40, "The underlined line"),
        intro: text(300, "The introduction"),
      }),
      defaults: {
        kicker: "Holiday-home management in Aotearoa",
        headline: "Your place,",
        highlight: "looked after.",
        intro:
          "Listings, guests, cleaning and clear monthly statements, handled by a local team in your area. You get the income and your own summer week.",
      },
      fields: [
        { kind: "text", name: "kicker", label: "Small label above the headline", max: 60 },
        { kind: "text", name: "headline", label: "Headline, first line", max: 40 },
        { kind: "text", name: "highlight", label: "Headline, second line (with the coral squiggle)", max: 40 },
        { kind: "text", name: "intro", label: "Introduction", max: 300, multiline: true },
      ],
    }),
    promises: section({
      label: "Promises",
      description: "The short chips under the hero.",
      schema: z.object({ items: textList(1, 6, 40) }),
      defaults: { items: [...promises] },
      fields: [{ kind: "textList", name: "items", label: "Promises", itemLabel: "Promise", min: 1, max: 6, itemMax: 40 }],
    }),
    how_it_works: section({
      label: "How it works",
      description: "The numbered steps.",
      schema: z.object({
        kicker: text(40, "The label"),
        title: text(80, "The heading"),
        steps: z.array(titleBody).min(2, "Add at least 2 steps.").max(5, "No more than 5 steps."),
      }),
      defaults: {
        kicker: "How it works",
        title: "Three steps. Zero hassle.",
        steps: howItWorks.map((s) => ({ title: s.title, body: s.body })),
      },
      fields: [
        { kind: "text", name: "kicker", label: "Small label above the heading", max: 40 },
        { kind: "text", name: "title", label: "Heading", max: 80 },
        {
          kind: "objectList",
          name: "steps",
          label: "Steps",
          itemLabel: "Step",
          min: 2,
          max: 5,
          fields: [
            { kind: "text", name: "title", label: "Step title", max: 80 },
            { kind: "text", name: "body", label: "Step text", max: 400, multiline: true },
          ],
        },
      ],
    }),
    services: section({
      label: "Services and fees",
      description: "The service levels with their fees. Fees stay marked [YOUR FEE] until confirmed.",
      schema: z.object({
        kicker: text(40, "The label"),
        title: text(80, "The heading"),
        featuredBadge: text(40, "The badge"),
        feeSuffix: text(40, "The fee note"),
        tiers: z
          .array(
            z.object({
              name: text(40, "The name"),
              summary: text(200, "The summary"),
              fee: text(20, "The fee"),
              featured: z.boolean(),
              includes: textList(1, 8, 100),
            }),
          )
          .min(1, "Add at least one service level.")
          .max(3, "No more than 3 service levels."),
      }),
      defaults: {
        kicker: "Services",
        title: "Pick your level of help.",
        featuredBadge: "Most owners choose this",
        feeSuffix: "of booking income",
        tiers: serviceTiers.map((t) => ({
          name: t.name,
          summary: t.summary,
          fee: t.fee,
          featured: t.featured,
          includes: [...t.includes],
        })),
      },
      fields: [
        { kind: "text", name: "kicker", label: "Small label above the heading", max: 40 },
        { kind: "text", name: "title", label: "Heading", max: 80 },
        { kind: "text", name: "featuredBadge", label: "Badge on the highlighted level", max: 40 },
        { kind: "text", name: "feeSuffix", label: "Words after each fee", max: 40 },
        {
          kind: "objectList",
          name: "tiers",
          label: "Service levels",
          itemLabel: "Service level",
          min: 1,
          max: 3,
          fields: [
            { kind: "text", name: "name", label: "Name", max: 40 },
            { kind: "text", name: "summary", label: "Summary", max: 200 },
            { kind: "text", name: "fee", label: "Fee", max: 20, hint: "For example 18%. Leave [YOUR FEE]% until confirmed." },
            { kind: "boolean", name: "featured", label: "Highlight this level" },
            { kind: "textList", name: "includes", label: "What's included", itemLabel: "Item", min: 1, max: 8, itemMax: 100 },
          ],
        },
      ],
    }),
    comparison: section({
      label: "Comparison table",
      description: "\"Why us\": how PlaceKeeper compares. The first column is highlighted.",
      schema: z
        .object({
          kicker: text(40, "The label"),
          title: text(80, "The heading"),
          columns: textList(3, 3, 30),
          rows: z
            .array(z.object({ label: text(80, "The row label"), values: textList(3, 3, 30) }))
            .min(1, "Add at least one row.")
            .max(10, "No more than 10 rows."),
        }),
      defaults: {
        kicker: "Why us",
        title: "Local care, without the guesswork.",
        columns: [...comparison.columns],
        rows: comparison.rows.map((r) => ({ label: r.label, values: [...r.values] })),
      },
      fields: [
        { kind: "text", name: "kicker", label: "Small label above the heading", max: 40 },
        { kind: "text", name: "title", label: "Heading", max: 80 },
        { kind: "textList", name: "columns", label: "Column headings", itemLabel: "Column", min: 3, max: 3, itemMax: 30, fixed: true },
        {
          kind: "objectList",
          name: "rows",
          label: "Rows",
          itemLabel: "Row",
          min: 1,
          max: 10,
          fields: [
            { kind: "text", name: "label", label: "Row label", max: 80 },
            { kind: "textList", name: "values", label: "Answers (one per column)", itemLabel: "Answer", min: 3, max: 3, itemMax: 30, fixed: true },
          ],
        },
      ],
    }),
    stays: section({
      label: "Our stays heading",
      description: "The heading above the featured properties. The properties themselves come in Milestone 3.",
      schema: z.object({ kicker: text(40, "The label"), title: text(80, "The heading") }),
      defaults: { kicker: "Our stays", title: "Places we look after." },
      fields: [
        { kind: "text", name: "kicker", label: "Small label above the heading", max: 40 },
        { kind: "text", name: "title", label: "Heading", max: 80 },
      ],
    }),
    cta: section({
      label: "Call to action",
      description: "The green panel at the bottom of the home page.",
      schema: callToAction,
      defaults: {
        title: "What could your place earn?",
        text: "A free, no-obligation appraisal from someone who knows your area.",
        button: "Get my free appraisal",
      },
      fields: ctaFields,
    }),
  },
  services: {
    intro: section({
      label: "Page heading",
      description: "The top of the Services page.",
      schema: pageIntro,
      defaults: {
        kicker: "Services",
        title: "Everything your holiday home needs.",
        intro:
          "One local team looks after your listings, guests, cleaning and money, so you don't have to juggle five different people.",
      },
      fields: introFields,
    }),
    short_term: section({
      label: "Short-term rental services",
      description: "The numbered list of what's included.",
      schema: z.object({
        kicker: text(40, "The label"),
        title: text(80, "The heading"),
        aside: text(200, "The side note"),
        items: z.array(titleBody).min(1, "Add at least one service.").max(10, "No more than 10 services."),
      }),
      defaults: {
        kicker: "Available now",
        title: "Short-term rental management",
        aside: "For baches, holiday homes and apartments on Airbnb and Bookabach.",
        items: shortTermServices.map((s) => ({ title: s.title, body: s.body })),
      },
      fields: [
        { kind: "text", name: "kicker", label: "Small label above the heading", max: 40 },
        { kind: "text", name: "title", label: "Heading", max: 80 },
        { kind: "text", name: "aside", label: "Side note", max: 200 },
        {
          kind: "objectList",
          name: "items",
          label: "Services",
          itemLabel: "Service",
          min: 1,
          max: 10,
          fields: [
            { kind: "text", name: "title", label: "Title", max: 80 },
            { kind: "text", name: "body", label: "Text", max: 400, multiline: true },
          ],
        },
      ],
    }),
    long_term: section({
      label: "Long-term rentals panel",
      description: "The \"Coming soon\" panel.",
      schema: z.object({
        badge: text(30, "The badge"),
        title: text(80, "The heading"),
        text: text(400, "The text"),
        button: text(40, "The button text"),
      }),
      defaults: {
        badge: "Coming soon",
        title: "Long-term rental management",
        text: "Tenant finding, bond lodgement, rent collection, routine inspections and Healthy Homes compliance, all in the same owner portal. Register your interest and we'll be in touch when it launches.",
        button: "Register your interest",
      },
      fields: [
        { kind: "text", name: "badge", label: "Badge", max: 30 },
        { kind: "text", name: "title", label: "Heading", max: 80 },
        { kind: "text", name: "text", label: "Text", max: 400, multiline: true },
        { kind: "text", name: "button", label: "Button text", max: 40 },
      ],
    }),
  },
  about: {
    intro: section({
      label: "Page heading",
      description: "The top of the About page.",
      schema: pageIntro,
      defaults: {
        kicker: "About us",
        title: "We live here too.",
        intro:
          "Holiday homes are best looked after by people who live nearby and answer their phone. That's the whole idea.",
      },
      fields: introFields,
    }),
    story: section({
      label: "Our story",
      description: "The story paragraphs.",
      schema: z.object({
        kicker: text(40, "The label"),
        title: text(80, "The heading"),
        paragraphs: textList(1, 5, 800),
      }),
      defaults: {
        kicker: "Our story",
        title: "Cared for, not just listed.",
        paragraphs: [
          "Many owners we talk to have tried managing guests themselves, or used a big agency where they never spoke to the same person twice. We wanted something in between: a small, local team with the systems of a much bigger operation.",
          "We handle the listings, guests, cleaning and maintenance. You get an online portal and a clear monthly statement showing exactly what your place earned, what it cost and what GST applies.",
        ],
      },
      fields: [
        { kind: "text", name: "kicker", label: "Small label above the heading", max: 40 },
        { kind: "text", name: "title", label: "Heading", max: 80 },
        { kind: "textList", name: "paragraphs", label: "Paragraphs", itemLabel: "Paragraph", min: 1, max: 5, itemMax: 800 },
      ],
    }),
    values: section({
      label: "Our values",
      description: "The three values.",
      schema: z.object({
        kicker: text(40, "The label"),
        title: text(80, "The heading"),
        items: z.array(titleBody).min(1, "Add at least one value.").max(6, "No more than 6 values."),
      }),
      defaults: {
        kicker: "What we stand for",
        title: "Our values",
        items: values.map((v) => ({ title: v.title, body: v.body })),
      },
      fields: [
        { kind: "text", name: "kicker", label: "Small label above the heading", max: 40 },
        { kind: "text", name: "title", label: "Heading", max: 80 },
        {
          kind: "objectList",
          name: "items",
          label: "Values",
          itemLabel: "Value",
          min: 1,
          max: 6,
          fields: [
            { kind: "text", name: "title", label: "Value", max: 80 },
            { kind: "text", name: "body", label: "Text", max: 400, multiline: true },
          ],
        },
      ],
    }),
    regions: section({
      label: "Where we work",
      description: "The panel listing the regions. The region names come from the regions list.",
      schema: callToAction,
      defaults: {
        title: "Where we work",
        text: "Not on the list? Ask us anyway: we're growing.",
        button: "Get in touch",
      },
      fields: [
        { kind: "text", name: "title", label: "Heading", max: 80 },
        { kind: "text", name: "text", label: "Text after the region names", max: 300, multiline: true },
        { kind: "text", name: "button", label: "Button text", max: 40 },
      ],
    }),
  },
  contact: {
    intro: section({
      label: "Page heading",
      description: "The top of the Contact page.",
      schema: pageIntro,
      defaults: {
        kicker: "Contact",
        title: "Talk to a local.",
        intro: "Questions about managing your holiday home? Call, email, or ask for a free rental appraisal.",
      },
      fields: introFields,
    }),
    cta: section({
      label: "Appraisal panel",
      description: "The panel under the contact details.",
      schema: callToAction,
      defaults: {
        title: "Thinking of renting out your place?",
        text: "Tell us about your property and we'll come back within two working days with a realistic estimate.",
        button: "Get a free appraisal",
      },
      fields: ctaFields,
    }),
  },
  privacy: {
    intro: section({
      label: "Page heading",
      description: "The top of the Privacy policy page.",
      schema: pageIntro,
      defaults: {
        kicker: "Privacy policy",
        title: "Your information, looked after.",
        intro: "What we collect, why, who we share it with, and how to see or correct what we hold about you.",
      },
      fields: introFields,
    }),
    body: section({
      label: "Policy",
      description: "The policy itself. Have it checked by a lawyer before launch.",
      schema: legalBody,
      defaults: { lastUpdated: "21/12/2026", body: privacyPolicyMarkdown },
      fields: legalBodyFields,
    }),
  },
  terms: {
    intro: section({
      label: "Page heading",
      description: "The top of the Terms of use page.",
      schema: pageIntro,
      defaults: {
        kicker: "Terms of use",
        title: "The fine print.",
        intro: "The rules for using this website and what our free rental appraisals do and don't promise.",
      },
      fields: introFields,
    }),
    body: section({
      label: "Terms",
      description: "The terms themselves. Have them checked by a lawyer before launch.",
      schema: legalBody,
      defaults: { lastUpdated: "21/12/2026", body: termsMarkdown },
      fields: legalBodyFields,
    }),
  },
} as const;

export type PageKey = keyof typeof sections;
export type SectionKey<P extends PageKey> = keyof (typeof sections)[P] & string;
export type PageContent<P extends PageKey> = {
  [K in SectionKey<P>]: (typeof sections)[P][K] extends SectionDef<infer S> ? z.infer<S> : never;
};

export const pages: { key: PageKey; label: string; path: string }[] = [
  { key: "home", label: "Home", path: "/" },
  { key: "services", label: "Services", path: "/services" },
  { key: "about", label: "About", path: "/about" },
  { key: "contact", label: "Contact", path: "/contact" },
  { key: "privacy", label: "Privacy policy", path: "/privacy" },
  { key: "terms", label: "Terms of use", path: "/terms" },
];

export function isPageKey(value: string): value is PageKey {
  return Object.hasOwn(sections, value);
}

export function getSectionDef(page: string, key: string): SectionDef<z.ZodType> | null {
  if (!isPageKey(page)) return null;
  const pageSections = sections[page] as Record<string, SectionDef<z.ZodType>>;
  return Object.hasOwn(pageSections, key) ? pageSections[key] : null;
}

/** Text that still holds a placeholder like "[YOUR FEE]". */
export function hasPlaceholder(value: unknown): boolean {
  return JSON.stringify(value ?? "").match(/\[[A-Z][A-Z ]+\]/) !== null;
}

/**
 * Builds a page's content from stored section JSON, falling back to the default for
 * any section that's missing or no longer matches its schema.
 */
export function resolvePageContent<P extends PageKey>(page: P, stored: Record<string, unknown>): PageContent<P> {
  const pageSections = sections[page] as Record<string, SectionDef<z.ZodType>>;
  const content: Record<string, unknown> = {};
  for (const [key, def] of Object.entries(pageSections)) {
    const parsed = stored[key] === undefined ? null : def.schema.safeParse(stored[key]);
    content[key] = parsed?.success ? parsed.data : def.defaults;
  }
  return content as PageContent<P>;
}
