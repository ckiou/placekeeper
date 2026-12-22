import { describe, expect, it } from "vitest";

import { postFormSchema, postSchema, postState, slugify, slugifyTyping } from "./posts";

describe("slugify", () => {
  it.each([
    ["Best walks near Taupō!", "best-walks-near-taupo"],
    ["  Waiheke: wine & beaches  ", "waiheke-wine-and-beaches"],
    ["Ngā mihi -- welcome", "nga-mihi-welcome"],
    ["!!!", ""],
  ])("%j -> %j", (title, slug) => {
    expect(slugify(title)).toBe(slug);
  });

  it("makes addresses the database accepts, at most 100 characters", () => {
    const slug = slugify("word ".repeat(60));
    expect(slug.length).toBeLessThanOrEqual(100);
    expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});

describe("slugifyTyping", () => {
  it.each([
    ["150 Astley Avenue, New Lynn", "150-astley-avenue-new-lynn"],
    ["lake ", "lake-"],
    ["lake-", "lake-"],
    ["lake--", "lake-"],
    ["Taupō", "taupo"],
    [" ", ""],
  ])("%j -> %j", (text, slug) => {
    expect(slugifyTyping(text)).toBe(slug);
  });

  it("stays within 100 characters", () => {
    expect(slugifyTyping(`${"a".repeat(100)} `)).toHaveLength(100);
  });
});

const valid = {
  title: "Getting to Waiheke",
  slug: "getting-to-waiheke",
  excerpt: "",
  bodyMarkdown: "## Ferries",
  coverImagePath: null,
  coverImageAlt: "",
  region: "Auckland" as const,
  status: "draft" as const,
  publishedAt: null,
  seoTitle: "",
  seoDescription: "",
};

describe("postSchema", () => {
  it("accepts a valid post and stores empty optional text as null", () => {
    const parsed = postSchema.parse(valid);
    expect(parsed.excerpt).toBeNull();
    expect(parsed.seoTitle).toBeNull();
  });

  it("rejects bad web addresses", () => {
    for (const slug of ["Getting-There", "two--hyphens", "-start", "with space", "a/b"]) {
      expect(postSchema.safeParse({ ...valid, slug }).success, slug).toBe(false);
    }
  });

  it("needs a description of the cover photo", () => {
    const result = postSchema.safeParse({ ...valid, coverImagePath: "posts/abc-123.webp" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["coverImageAlt"]);
    expect(postSchema.safeParse({ ...valid, coverImagePath: "posts/abc-123.webp", coverImageAlt: "Ferry" }).success).toBe(true);
  });

  it("only accepts cover photos from the posts folder", () => {
    for (const coverImagePath of ["../secret.webp", "posts/a.svg", "https://evil.test/a.webp", "other/a.webp"]) {
      expect(postSchema.safeParse({ ...valid, coverImagePath, coverImageAlt: "x" }).success, coverImagePath).toBe(false);
    }
  });

  it("only knows our regions", () => {
    expect(postSchema.safeParse({ ...valid, region: "Wellington" }).success).toBe(false);
    expect(postSchema.safeParse({ ...valid, region: null }).success).toBe(true);
  });

  it("accepts a publish date with a time zone", () => {
    expect(postSchema.safeParse({ ...valid, publishedAt: "2026-12-24T09:00:00.000Z" }).success).toBe(true);
    expect(postSchema.safeParse({ ...valid, publishedAt: "24/12/2026" }).success).toBe(false);
  });
});

describe("postFormSchema", () => {
  const form = { ...valid, region: "" as const, publishedAtLocal: "" };
  it("accepts an empty or full NZ date and time", () => {
    expect(postFormSchema.safeParse(form).success).toBe(true);
    expect(postFormSchema.safeParse({ ...form, publishedAtLocal: "2026-12-24T09:00" }).success).toBe(true);
    expect(postFormSchema.safeParse({ ...form, publishedAtLocal: "tomorrow" }).success).toBe(false);
  });
});

describe("postState", () => {
  const now = new Date("2026-12-20T00:00:00Z");
  it("tells drafts, published and scheduled posts apart", () => {
    expect(postState("draft", null, now)).toBe("draft");
    expect(postState("draft", "2027-01-01T00:00:00Z", now)).toBe("draft");
    expect(postState("published", "2026-12-19T00:00:00Z", now)).toBe("published");
    expect(postState("published", "2026-12-21T00:00:00Z", now)).toBe("scheduled");
  });
});
