import { afterEach, describe, expect, it, vi } from "vitest";

import { buildLabel } from "./build-info";

describe("buildLabel", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("shows the version, commit and NZ build date", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "1.0.0");
    vi.stubEnv("NEXT_PUBLIC_BUILD_COMMIT", "6a47a5e");
    vi.stubEnv("NEXT_PUBLIC_BUILD_TIME", "2026-12-21T19:45:00Z"); // 22/12 in New Zealand
    expect(buildLabel()).toBe("v1.0.0 · 6a47a5e · 22/12/2026");
  });
});
