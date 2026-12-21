import { expect, test, type Page } from "@playwright/test";
import pg from "pg";

/**
 * Milestone 2: the appraisal form saves a lead that the admin works through, the
 * privacy policy is edited in the CMS, and the search engine files respond.
 */

const ADMIN = { email: "admin@example.test", password: "placekeeper-local-only" };
const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const PRIVACY_HEADING = "E2E privacy heading";

async function db<T>(fn: (client: pg.Client) => Promise<T>): Promise<T> {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

/** Removes test leads (they also count towards the form's rate limit) and the privacy edit. */
async function cleanDatabase() {
  await db(async (client) => {
    await client.query("delete from public.leads where email like 'e2e-%@example.test'");
    await client.query("delete from public.page_sections where page = 'privacy'");
  });
}

async function logInAsAdmin(page: Page, next: string) {
  await page.goto(`/admin/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(new RegExp(`${next}$`));
}

async function fillAppraisal(page: Page, email: string) {
  await page.goto("/appraisal");
  await page.getByLabel("Your name").fill("Aroha E2E");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Property address").fill("12 Lakeview Drive, Acacia Bay");
  await page.getByLabel("Region").selectOption("Taupō");
  await page.getByLabel("Bedrooms").selectOption("3");
  await page.getByLabel("How is it used now?").selectOption({ label: "Family holiday home, not yet rented" });
  await page.getByLabel(/Anything else/).fill("We use it over Christmas.");
}

test.beforeAll(cleanDatabase);
test.afterAll(cleanDatabase);

test("a visitor's appraisal request is saved, and the admin works through it", async ({ page, isMobile }, testInfo) => {
  const email = `e2e-${testInfo.project.name}@example.test`;
  await fillAppraisal(page, email);
  await page.getByRole("button", { name: "Request my free appraisal" }).click();
  await expect(page.getByRole("heading", { name: "Thanks, Aroha!" })).toBeVisible();

  const [lead] = await db(async (client) =>
    (await client.query("select id, status, region, source_page, submitter_hash from public.leads where email = $1", [email]))
      .rows,
  );
  expect(lead).toMatchObject({ status: "new", region: "Taupō", source_page: "/appraisal" });
  // Only a hash of the address is kept (when the salt is set), never the address itself.
  if (lead.submitter_hash) expect(lead.submitter_hash).toMatch(/^[0-9a-f]{64}$/);

  test.skip(isMobile, "The admin side is checked on desktop.");

  await logInAsAdmin(page, "/admin/leads");
  await expect(page.getByText("Email alerts are off")).toBeVisible();
  await page.getByRole("link", { name: "Aroha E2E" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Aroha E2E" })).toBeVisible();
  await expect(page.getByText("We use it over Christmas.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Email Aroha/ })).toHaveAttribute("href", new RegExp(`^mailto:${email}`));

  await page.getByRole("combobox", { name: "Status" }).selectOption("contacted");
  await page.getByRole("textbox", { name: "Your notes" }).fill("Called on 21/12, booked a visit.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();

  const [saved] = await db(async (client) =>
    (await client.query("select status, admin_notes from public.leads where id = $1", [lead.id])).rows,
  );
  expect(saved).toEqual({ status: "contacted", admin_notes: "Called on 21/12, booked a visit." });
});

test("the form checks the fields before sending", async ({ page }) => {
  await page.goto("/appraisal");
  await page.getByRole("button", { name: "Request my free appraisal" }).click();
  await expect(page.getByText("Please enter your name.")).toBeVisible();
  await expect(page.getByText("Please choose a region.")).toBeVisible();
});

test("a bot that fills the hidden field gets thanked, but nothing is saved", async ({ page }, testInfo) => {
  const email = `e2e-bot-${testInfo.project.name}@example.test`;
  await fillAppraisal(page, email);
  // Bots fill every input, including the one hidden from people.
  await page.locator("#website").fill("https://spam.example", { force: true });
  await page.getByRole("button", { name: "Request my free appraisal" }).click();
  await expect(page.getByRole("heading", { name: "Thanks, Aroha!" })).toBeVisible();

  const { rows } = await db((client) => client.query("select 1 from public.leads where email = $1", [email]));
  expect(rows).toEqual([]);
});

test("the footer links to the privacy policy and terms", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy policy" }).click();
  await expect(page).toHaveURL("/privacy");
  await expect(page.getByRole("heading", { level: 2, name: "Your rights" })).toBeVisible();
  await page.getByRole("contentinfo").getByRole("link", { name: "Terms of use" }).click();
  await expect(page).toHaveURL("/terms");
  await expect(page.getByRole("heading", { level: 2, name: "Rental appraisals" })).toBeVisible();
});

test("the admin edits and publishes the privacy policy", async ({ page, browser, isMobile }) => {
  test.skip(isMobile, "Admin editing is checked on desktop.");
  await logInAsAdmin(page, "/admin/website/pages/privacy");
  const heading = page.getByRole("region", { name: "Page heading" });
  await heading.getByRole("textbox", { name: "Heading", exact: true }).fill(PRIVACY_HEADING);
  await heading.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(heading.getByRole("status")).toContainText("Published");

  const visitor = await browser.newPage();
  // The server finishes refreshing its cache a moment after "Published": retry briefly.
  await expect(async () => {
    await visitor.goto("/privacy");
    await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(PRIVACY_HEADING, { timeout: 500 });
  }).toPass({ timeout: 10_000 });
  await visitor.close();
});

test("robots.txt, the sitemap and the sharing picture respond", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBe(true);
  // Search engines stay out until SITE_INDEXING=on at launch.
  expect(await robots.text()).toContain("Disallow: /");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  const xml = await sitemap.text();
  expect(xml).toContain("/appraisal</loc>");
  expect(xml).toContain("/privacy</loc>");
  expect(xml).not.toContain("/admin");

  const image = await request.get("/opengraph-image");
  expect(image.headers()["content-type"]).toBe("image/png");
});

test("every website page names the sharing picture and its own address", async ({ page }) => {
  for (const path of ["/", "/services", "/privacy"]) {
    await page.goto(path);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/opengraph-image/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${path === "/" ? "" : path}$`));
  }
});
