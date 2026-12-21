import { describe, expect, it } from "vitest";

import {
  bookingLinksSchema,
  bpsToPercent,
  centsToDollars,
  dollarsToCents,
  isChannelUrl,
  isPhotoPath,
  percentToBps,
  propertyAccessSchema,
  propertyDetailsSchema,
  propertyFeesSchema,
  propertyOwnersSchema,
} from "./properties";

const a = "00000000-0000-4000-8000-0000000000c1";
const b = "00000000-0000-4000-8000-0000000000c3";

const details = {
  name: "Acacia Bay Lakefront",
  slug: "acacia-bay-lakefront",
  addressLine: "",
  suburb: "Acacia Bay",
  town: "Taupō",
  region: "Taupō",
  bedrooms: "4",
  bathrooms: "2",
  sleeps: "8",
  summary: "",
  highlights: "Lake views\n\n  Spa pool  \n",
  showOnWebsite: true,
  featured: true,
};

describe("property details", () => {
  it("turns form text into stored values", () => {
    const parsed = propertyDetailsSchema.parse(details);
    expect(parsed.bedrooms).toBe(4);
    expect(parsed.addressLine).toBeNull();
    expect(parsed.highlights).toEqual(["Lake views", "Spa pool"]);
  });

  it("checks counts, regions and slugs", () => {
    expect(propertyDetailsSchema.safeParse({ ...details, bedrooms: "lots" }).success).toBe(false);
    expect(propertyDetailsSchema.safeParse({ ...details, bedrooms: "" }).success).toBe(true);
    expect(propertyDetailsSchema.safeParse({ ...details, region: "Wellington" }).success).toBe(false);
    expect(propertyDetailsSchema.safeParse({ ...details, slug: "Acacia Bay" }).success).toBe(false);
  });

  it("only features properties shown on the website", () => {
    expect(propertyDetailsSchema.safeParse({ ...details, showOnWebsite: false, featured: true }).success).toBe(false);
  });

  it("limits highlights", () => {
    const many = Array.from({ length: 9 }, (_, i) => `Highlight ${i}`).join("\n");
    expect(propertyDetailsSchema.safeParse({ ...details, highlights: many }).success).toBe(false);
  });
});

describe("fees", () => {
  it("converts percentages and dollars exactly", () => {
    expect(percentToBps("18")).toBe(1800);
    expect(percentToBps("18.5%")).toBe(1850);
    expect(percentToBps("0.25")).toBe(25);
    expect(percentToBps("101")).toBeNull();
    expect(percentToBps("-1")).toBeNull();
    expect(bpsToPercent(1850)).toBe("18.5");
    expect(bpsToPercent(1800)).toBe("18");
    expect(bpsToPercent(25)).toBe("0.25");
    expect(dollarsToCents("120")).toBe(12000);
    expect(dollarsToCents("$1,120.5")).toBe(112050);
    expect(dollarsToCents("0.07")).toBe(7);
    expect(dollarsToCents("12.345")).toBeNull();
    expect(centsToDollars(12050)).toBe("120.50");
    expect(centsToDollars(7)).toBe("0.07");
  });

  it("allows blank fees (not set yet)", () => {
    expect(propertyFeesSchema.parse({ managementFeePercent: "", cleaningFee: "" })).toEqual({
      managementFeePercent: null,
      cleaningFee: null,
    });
    expect(propertyFeesSchema.parse({ managementFeePercent: "18", cleaningFee: "120" })).toEqual({
      managementFeePercent: 1800,
      cleaningFee: 12000,
    });
  });
});

describe("owners and shares", () => {
  it("needs shares that add up to 100%", () => {
    expect(propertyOwnersSchema.safeParse({ owners: [{ ownerId: a, sharePercent: "100" }] }).success).toBe(true);
    expect(
      propertyOwnersSchema.safeParse({
        owners: [
          { ownerId: a, sharePercent: "50" },
          { ownerId: b, sharePercent: "50" },
        ],
      }).success,
    ).toBe(true);
    expect(
      propertyOwnersSchema.safeParse({
        owners: [
          { ownerId: a, sharePercent: "60" },
          { ownerId: b, sharePercent: "50" },
        ],
      }).success,
    ).toBe(false);
  });

  it("refuses the same owner twice and zero shares", () => {
    expect(
      propertyOwnersSchema.safeParse({
        owners: [
          { ownerId: a, sharePercent: "50" },
          { ownerId: a, sharePercent: "50" },
        ],
      }).success,
    ).toBe(false);
    expect(propertyOwnersSchema.safeParse({ owners: [{ ownerId: a, sharePercent: "0" }] }).success).toBe(false);
  });

  it("allows a property with no owners yet", () => {
    expect(propertyOwnersSchema.safeParse({ owners: [] }).success).toBe(true);
  });
});

describe("booking links", () => {
  it("accepts only https links on the booking site's own domain", () => {
    expect(isChannelUrl("airbnb", "https://www.airbnb.co.nz/rooms/123")).toBe(true);
    expect(isChannelUrl("airbnb", "https://airbnb.com/rooms/123")).toBe(true);
    expect(isChannelUrl("airbnb", "http://www.airbnb.co.nz/rooms/123")).toBe(false);
    expect(isChannelUrl("airbnb", "https://airbnb.co.nz.evil.test/rooms/123")).toBe(false);
    expect(isChannelUrl("airbnb", "https://notairbnb.co.nz/")).toBe(false);
    expect(isChannelUrl("bookabach", "https://www.bookabach.co.nz/123")).toBe(true);
    expect(isChannelUrl("trademe", "https://www.trademe.co.nz/a/123")).toBe(true);
    expect(isChannelUrl("trademe", "javascript:alert(1)")).toBe(false);
  });

  it("allows blank links", () => {
    const blank = { url: "", active: true };
    expect(bookingLinksSchema.safeParse({ airbnb: blank, bookabach: blank, trademe: blank }).success).toBe(true);
    expect(
      bookingLinksSchema.safeParse({ airbnb: { url: "https://evil.test", active: true }, bookabach: blank, trademe: blank }).success,
    ).toBe(false);
  });
});

describe("access and photos", () => {
  it("limits access text", () => {
    expect(propertyAccessSchema.safeParse({ doorCode: "1234", wifiPassword: "", notes: "" }).success).toBe(true);
    expect(propertyAccessSchema.safeParse({ doorCode: "x".repeat(101), wifiPassword: "", notes: "" }).success).toBe(false);
  });

  it("accepts only random file names in the property's own folder", () => {
    const p = "00000000-0000-4000-8000-000000000101";
    const file = "0b9c2c1e-3f1a-4c55-9a43-2b1d8e7f6a50.webp";
    expect(isPhotoPath(p, `properties/${p}/${file}`)).toBe(true);
    expect(isPhotoPath(p, `properties/00000000-0000-4000-8000-000000000102/${file}`)).toBe(false);
    expect(isPhotoPath(p, `properties/${p}/../x.webp`)).toBe(false);
    expect(isPhotoPath(p, `posts/${file}`)).toBe(false);
  });
});
