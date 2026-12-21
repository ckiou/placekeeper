import { describe, expect, it } from "vitest";

import { buildStatementReady } from "./statement-ready";

describe("buildStatementReady", () => {
  const email = buildStatementReady({
    ownerName: "Tom <Lee>",
    monthLabel: "January 2027",
    statementUrl: "https://placekeeper.example/portal/statements/abc",
  });

  it("names the month and links to the portal", () => {
    expect(email.subject).toBe("Your PlaceKeeper statement for January 2027 is ready");
    expect(email.text).toContain("https://placekeeper.example/portal/statements/abc");
    expect(email.html).toContain('href="https://placekeeper.example/portal/statements/abc"');
  });

  it("carries no amounts", () => {
    expect(email.text).not.toMatch(/\$|\d+\.\d{2}/);
    expect(email.html).not.toMatch(/\$\d/);
  });

  it("escapes the owner's name", () => {
    expect(email.html).toContain("Kia ora Tom,");
    expect(buildStatementReady({ ownerName: "<b>", monthLabel: "x", statementUrl: "y" }).html).toContain("&lt;b&gt;");
  });
});
