import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { heroSamplePhoto, samplePhotoFor } from "./sample-photos";

const seed = readFileSync("supabase/seed.sql", "utf8");
const sampleSlugs = [...seed.matchAll(/'00000000-0000-4000-8000-000000000001', '([a-z-]+)', '[^']+', '[^']+',/g)].map((m) => m[1]);

describe("sample photos", () => {
  it("gives every sample property in the seed a labelled photo that exists", () => {
    expect(sampleSlugs).toHaveLength(6);
    for (const photo of [heroSamplePhoto, ...sampleSlugs.map(samplePhotoFor)]) {
      expect(photo?.alt).toMatch(/^Sample photo: /);
      expect(existsSync(`public${photo?.url}`)).toBe(true);
    }
  });

  it("never gives another property a sample photo", () => {
    expect(samplePhotoFor("a-real-home")).toBeNull();
    expect(samplePhotoFor("constructor")).toBeNull();
  });
});
