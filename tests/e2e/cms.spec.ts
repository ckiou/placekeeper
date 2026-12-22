import { expect, test, type Page } from "@playwright/test";
import pg from "pg";

/**
 * The website CMS: an admin edits page text (draft, preview, publish) and writes a guide
 * that only appears once published. Runs on desktop only: admins edit on a computer.
 */

const ADMIN = { email: "admin@example.test", password: "placekeeper-local-only" };
const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const HEADLINE = "E2E headline,";
const GUIDE = { title: "E2E test guide to Waiheke", slug: "e2e-test-guide-to-waiheke" };

/** Removes leftovers from an earlier failed run. */
async function cleanDatabase() {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    await client.query("delete from public.page_sections where page = 'home' and section_key = 'hero'");
    await client.query("delete from public.posts where slug = $1", [GUIDE.slug]);
  } finally {
    await client.end();
  }
}

/**
 * The server finishes refreshing its cache a moment after the admin sees "Published",
 * so a visitor in that instant can still get the old page once. Retry briefly.
 */
async function expectHeadline(visitor: Page, text: string) {
  await expect(async () => {
    await visitor.goto("/");
    await expect(visitor.getByRole("heading", { level: 1 })).toContainText(text, { timeout: 500 });
  }).toPass({ timeout: 10_000 });
}

async function logInAsAdmin(page: Page) {
  await page.goto("/admin/login?next=%2Fadmin%2Fwebsite");
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/admin\/website$/);
}

test.describe("website CMS", () => {
  test.skip(({ isMobile }) => isMobile, "Admin editing is checked on desktop.");
  test.beforeAll(cleanDatabase);
  test.afterAll(cleanDatabase);

  test("page text: save a draft, preview it, then publish", async ({ page, browser }) => {
    await logInAsAdmin(page);
    await page.getByRole("link", { name: /^Home/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Home page");

    const hero = page.getByRole("region", { name: "Hero" });
    await expect(hero.getByText("Original text")).toBeVisible();
    await hero.getByLabel("Headline, first line").fill(HEADLINE);
    await hero.getByRole("button", { name: "Save draft" }).click();
    await expect(hero.getByRole("status")).toContainText("Draft saved");
    await expect(hero.getByText("Draft changes not published")).toBeVisible();

    // Visitors still see the live text.
    const visitor = await browser.newPage();
    await visitor.goto("/");
    await expect(visitor.getByRole("heading", { level: 1 })).toContainText("Your place,");

    // The admin previews the draft on the real page.
    await page.goto("/admin/website/preview?page=home");
    await expect(page).toHaveURL("/");
    await expect(page.getByText("Preview: you're seeing unpublished changes")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(HEADLINE);
    await page.getByRole("button", { name: "Exit preview" }).click();
    await expect(page.getByText("Preview: you're seeing unpublished changes")).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your place,");

    // Publish: everyone sees it.
    await page.goto("/admin/website/pages/home");
    await expect(hero.getByLabel("Headline, first line")).toHaveValue(HEADLINE);
    await hero.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(hero.getByRole("status")).toContainText("Published");
    await expect(hero.getByText("Published", { exact: true })).toBeVisible();
    await expectHeadline(visitor, HEADLINE);

    // Put the original text back (also refreshes the cached home page).
    await hero.getByLabel("Headline, first line").fill("Your place,");
    await hero.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(hero.getByRole("status")).toContainText("Published");
    await expectHeadline(visitor, "Your place,");
    await visitor.close();
  });

  test("a draft guide stays hidden until it's published", async ({ page, browser }) => {
    await logInAsAdmin(page);
    await page.goto("/admin/website/guides/new");
    await page.getByLabel("Title", { exact: true }).fill(GUIDE.title);
    const webAddress = page.getByLabel("Web address");
    await expect(webAddress).toHaveValue(GUIDE.slug);
    // Typed or autofilled text is tidied; emptying the box hands it back to the title.
    await webAddress.fill("Lake Walks, Taupō");
    await expect(webAddress).toHaveValue("lake-walks-taupo");
    await webAddress.fill("");
    await page.getByLabel("Title", { exact: true }).fill(GUIDE.title);
    await expect(webAddress).toHaveValue(GUIDE.slug);
    await page.getByLabel("Summary").fill("Ferries, beaches and where to eat.");
    await page.getByLabel("Article").fill("## Getting there\n\nTake the **ferry** from the city.\n\n<script>alert(1)</script>");
    await expect(page.getByRole("region", { name: "Live preview" }).getByRole("heading", { name: "Getting there" })).toBeVisible();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/website\/guides\/[0-9a-f-]{36}\?created=1$/);

    const visitor = await browser.newPage();
    await visitor.goto("/guides");
    await expect(visitor.getByText(GUIDE.title)).toHaveCount(0);
    // A page streamed after its shell can't change the status code, so Next.js marks
    // "not found" pages it streams with noindex instead of a 404 status.
    await visitor.goto(`/guides/${GUIDE.slug}`);
    await expect(visitor.getByText("This page could not be found.")).toBeVisible();

    await page.getByRole("radio", { name: "Published" }).check();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Saved and published.")).toBeVisible();

    await expect(async () => {
      await visitor.goto("/guides");
      await expect(visitor.getByRole("link", { name: GUIDE.title })).toBeVisible({ timeout: 500 });
    }).toPass({ timeout: 10_000 });
    await visitor.getByRole("link", { name: GUIDE.title }).click();
    await expect(visitor).toHaveURL(`/guides/${GUIDE.slug}`);
    await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(GUIDE.title);
    await expect(visitor.getByRole("heading", { level: 2, name: "Getting there" })).toBeVisible();
    await expect(visitor.locator("article strong")).toHaveText("ferry");
    // Raw HTML in the article is dropped, never run.
    expect(await visitor.locator("article script").count()).toBe(0);
    await expect(visitor.getByText("alert(1)")).toHaveCount(0);

    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Delete guide" }).click();
    await expect(page).toHaveURL(/\/admin\/website\/guides\?deleted=1$/);
    await expect(async () => {
      await visitor.goto("/guides");
      await expect(visitor.getByText(GUIDE.title)).toHaveCount(0, { timeout: 500 });
    }).toPass({ timeout: 10_000 });
    await visitor.close();
  });
});
