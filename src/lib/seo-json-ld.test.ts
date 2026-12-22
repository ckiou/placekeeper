import { describe, expect, it } from "vitest";

import { toSiteSettings } from "@/lib/content/settings";

import { localBusinessJsonLd } from "./seo-json-ld";

const real = toSiteSettings(
  { contactEmail: "kiaora@placekeeper.test", contactPhone: "07 123 4567", officeHours: "9 to 5", tagline: "Hi" },
  false,
);

describe("LocalBusiness structured data", () => {
  it("is left out while the contact details are placeholders", () => {
    expect(localBusinessJsonLd({ ...real, isPlaceholder: true }, "https://x.test")).toBeNull();
  });

  it("uses the CMS contact details and the regions served", () => {
    const data = JSON.parse(localBusinessJsonLd(real, "https://x.test")!);
    expect(data).toMatchObject({
      "@type": "LocalBusiness",
      name: "PlaceKeeper",
      email: "kiaora@placekeeper.test",
      telephone: "+6471234567",
      url: "https://x.test",
    });
    expect(data.areaServed.map((a: { name: string }) => a.name)).toEqual(["Auckland", "Waiheke Island", "Taupō"]);
  });

  it("can't break out of its script tag", () => {
    const json = localBusinessJsonLd({ ...real, officeHours: "</script><script>alert(1)</script>" }, "https://x.test</script>");
    expect(json).not.toContain("</script>");
  });
});
