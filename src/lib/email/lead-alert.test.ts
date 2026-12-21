import { describe, expect, it } from "vitest";

import { buildLeadAlert, type LeadForAlert } from "./lead-alert";

const lead: LeadForAlert = {
  id: "11111111-2222-4333-8444-555555555555",
  name: "Aroha Smith",
  email: "aroha@example.test",
  phone: "021 123 4567",
  address: "12 Lakeview Drive, Acacia Bay",
  region: "Taupō",
  bedrooms: "3",
  currentUse: "family-holiday-home",
  message: "We use it over Christmas.",
  // 9:05pm UTC on 20 December is 10:05am on 21 December in Auckland (NZDT).
  createdAt: "2026-12-20T21:05:00Z",
};

describe("lead alert email", () => {
  it("has a short subject with the name and region", () => {
    expect(buildLeadAlert(lead, "https://placekeeper.test").subject).toBe("New appraisal request: Aroha Smith, Taupō");
  });

  it("links to the lead in the admin portal", () => {
    const { html, text } = buildLeadAlert(lead, "https://placekeeper.test/");
    const url = "https://placekeeper.test/admin/leads/11111111-2222-4333-8444-555555555555";
    expect(text).toContain(url);
    expect(html).toContain(`href="${url}"`);
  });

  it("shows the received time in NZ time, DD/MM/YYYY", () => {
    expect(buildLeadAlert(lead, "https://x.test").text).toContain("Received: 21/12/2026, 10:05 am");
  });

  it("shows how the property is used as words, not the form's code", () => {
    expect(buildLeadAlert(lead, "https://x.test").text).toContain("Used now as: Family holiday home, not yet rented");
  });

  it("escapes everything the visitor typed", () => {
    const nasty = {
      ...lead,
      name: '<img src=x onerror="alert(1)">',
      message: "<script>steal()</script> & more",
    };
    const { html } = buildLeadAlert(nasty, "https://x.test");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;steal()&lt;/script&gt; &amp; more");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });

  it("keeps the subject on one line", () => {
    const { subject } = buildLeadAlert({ ...lead, name: "Aroha\r\nBcc: someone@example.test" }, "https://x.test");
    expect(subject).not.toMatch(/[\r\n]/);
  });

  it("says when no phone or message was given", () => {
    const { text } = buildLeadAlert({ ...lead, phone: null, message: null }, "https://x.test");
    expect(text).toContain("Phone: Not given");
    expect(text).toContain("Message:\n(none)");
  });
});
