import { defineConfig, devices } from "@playwright/test";

/**
 * Key login and access flows, against the local Supabase stack (`npm run db:start`).
 * Run with: npm run test:e2e -- --trace off
 */
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "off",
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions: executablePath ? { executablePath } : undefined } },
    { name: "phone", use: { ...devices["Pixel 7"], launchOptions: executablePath ? { executablePath } : undefined } },
  ],
  webServer: {
    // A production build: closest to the real site (and free of the dev-only overlay).
    command: "npm run build && CHANNEL_MOCK_ENABLED=1 npm run start",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
