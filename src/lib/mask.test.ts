import { describe, expect, it } from "vitest";

import { lastFour, maskSecret } from "./mask";

describe("masking", () => {
  it("keeps only the last four characters", () => {
    expect(lastFour("12-3456-7890123-001")).toBe("3001");
    expect(maskSecret("12-3456-7890123-001")).toBe("•••• 3001");
    expect(maskSecret("049-091-850")).toBe("•••• 1850");
  });

  it("hides short values completely", () => {
    expect(maskSecret("4321")).toBe("••••");
    expect(maskSecret("12")).toBe("••••");
    expect(maskSecret(null)).toBeNull();
  });
});
