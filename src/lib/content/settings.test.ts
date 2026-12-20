import { describe, expect, it } from "vitest";

import { defaultSiteSettings, phoneHref, siteSettingsSchema } from "./settings";

describe("contact details", () => {
  it("the placeholder details pass the rules", () => {
    expect(siteSettingsSchema.safeParse(defaultSiteSettings).success).toBe(true);
  });

  it.each([
    ["021 000 0000", "tel:+64210000000"],
    ["(07) 378 1234", "tel:+6473781234"],
    ["+64 9 123 4567", "tel:+6491234567"],
    ["0800 123 456", "tel:+64800123456"],
  ])("%s links to %s", (phone, href) => {
    expect(phoneHref(phone)).toBe(href);
  });

  it("rejects a bad email or phone", () => {
    expect(siteSettingsSchema.safeParse({ ...defaultSiteSettings, contactEmail: "hello" }).success).toBe(false);
    expect(siteSettingsSchema.safeParse({ ...defaultSiteSettings, contactPhone: "call us" }).success).toBe(false);
  });
});
