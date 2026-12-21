import { expect, test, type Page } from "@playwright/test";
import pg from "pg";

import { clearMailbox, latestLoginLink } from "./mailbox";

/**
 * Milestone 4: the admin adds a manual booking and its amounts (GST worked out), adds an
 * owner stay, and imports the sample (mock) calendar feed. The owner sees the stay and the
 * owner stay in their phone calendar, with no amounts, and never another owner's stays.
 */

const ADMIN = { email: "admin@example.test", password: "placekeeper-local-only" };
const OWNER1 = "owner1@example.test"; // Hana Walker: Acacia Bay, Kinloch, Ponsonby
const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const ACACIA = { id: "00000000-0000-4000-8000-000000000101", name: "Acacia Bay Lakefront" };
const MOCK_LISTING = "00000000-0000-4000-8000-000000000403"; // Nukuhau, Trade Me (owner 2)
const GUEST = "Wiremu";
const BLOCK_NOTE = "E2E family weekend";

async function cleanDatabase() {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    await client.query("delete from public.bookings where guest_first_name = $1", [GUEST]);
    await client.query("delete from public.blocks where note = $1", [BLOCK_NOTE]);
    await client.query("delete from public.bookings where channel_listing_id = $1", [MOCK_LISTING]);
    await client.query("delete from public.blocks where external_uid like 'mock-%'");
    await client.query(
      `update public.channel_feeds set last_synced_at = null, last_sync_ok = null, last_sync_error = null,
         consecutive_failures = 0 where channel_listing_id = $1`,
      [MOCK_LISTING],
    );
  } finally {
    await client.end();
  }
}

async function logInAsAdmin(page: Page) {
  await page.goto("/admin/login?next=%2Fadmin%2Fbookings");
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/admin\/bookings$/);
}

test.describe("bookings", () => {
  test.skip(({ isMobile }) => isMobile, "The admin side runs on desktop; the owner check opens its own phone-sized page.");
  test.describe.configure({ mode: "serial" });
  test.beforeAll(cleanDatabase);
  test.afterAll(cleanDatabase);

  test("admin adds a booking with amounts and an owner stay; the owner sees dates only", async ({ page, browser }) => {
    await logInAsAdmin(page);

    // A manual booking.
    await page.getByRole("link", { name: "Add booking" }).click();
    await page.getByLabel("Property").selectOption({ label: ACACIA.name });
    await page.getByLabel("Check-in").fill("2030-03-10");
    await page.getByLabel("Check-out").fill("2030-03-14");
    await expect(page.getByText("4 nights")).toBeVisible();
    await page.getByLabel("Guest's first name (optional)").fill(GUEST);
    await page.getByLabel("Guests (optional)").fill("4");
    await page.getByRole("button", { name: "Add booking" }).click();
    await expect(page).toHaveURL(/\/admin\/bookings\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${GUEST}’s stay`);

    // Its amounts: GST is worked out from the GST-inclusive total.
    const amounts = page.getByRole("region", { name: "Amounts" });
    await amounts.getByLabel("Total paid by the guest (NZD)").fill("1150.00");
    await expect(amounts.getByText("Worked out: $150.00")).toBeVisible();
    await amounts.getByLabel("Channel fee (NZD)").fill("172.50");
    await amounts.getByRole("button", { name: "Save amounts" }).click();
    await expect(amounts.getByRole("status")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("region", { name: "Amounts" })).toContainText("GST on the total: $150.00");

    // An owner stay at the same place.
    await page.goto("/admin/bookings/blocks/new");
    await page.getByLabel("Property").selectOption({ label: ACACIA.name });
    await page.getByLabel("Reason").selectOption({ label: "Owner stay" });
    await page.getByLabel("First day").fill("2030-03-20");
    await page.getByLabel("Available again on").fill("2030-03-23");
    await page.getByLabel("Note (optional)").fill(BLOCK_NOTE);
    await page.getByRole("button", { name: "Add block" }).click();
    await expect(page).toHaveURL(/view=calendar&start=2030-03-20/);
    await expect(page.getByRole("link", { name: /Acacia Bay Lakefront, Owner stay, 20\/03\/2030/ }).first()).toBeVisible();
    await page.goto("/admin/bookings?view=calendar&start=2030-03-10");
    await expect(page.getByRole("link", { name: new RegExp(`Acacia Bay Lakefront, ${GUEST}, Manual`) }).first()).toBeVisible();

    // Import the sample calendar on Nukuhau's Trade Me listing.
    await page.goto("/admin/properties/00000000-0000-4000-8000-000000000103#calendar-imports");
    const imports = page.getByRole("region", { name: "Calendar imports" });
    await imports.getByRole("button", { name: "Sync now" }).click();
    await expect(imports.getByRole("status").filter({ hasText: "Imported" })).toBeVisible();
    await page.goto("/admin/bookings?view=list");
    await page.getByLabel("Booked on").selectOption({ label: "Trade Me" });
    await page.getByLabel("When").selectOption({ label: "All dates" });
    await expect(page.getByText("3 bookings")).toBeVisible();

    // The owner, on a phone.
    await clearMailbox();
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const owner = await phone.newPage();
    await owner.goto("/login");
    await owner.getByLabel("Email").fill(OWNER1);
    await owner.getByRole("button", { name: "Send me a login link" }).click();
    await expect(owner.getByRole("status")).toContainText("a login link is on its way");
    await owner.goto(await latestLoginLink(OWNER1));
    await expect(owner).toHaveURL(/\/portal$/);

    await owner.goto(`/portal/bookings?property=${ACACIA.id}&month=2030-03`);
    const calendar = owner.getByRole("table");
    await expect(calendar).toContainText(`Sunday, 10 March 2030: booked, ${GUEST}, Manual, arrival day`);
    await expect(calendar).toContainText("Wednesday, 20 March 2030: blocked, Owner stay");
    await expect(calendar).toContainText("Monday, 25 March 2030: free");
    const main = owner.getByRole("main");
    await expect(main).toContainText(`${GUEST} (4 guests) · Manual`);
    await expect(main).toContainText(BLOCK_NOTE);
    // Dates only: no amounts anywhere in the owner portal.
    await expect(main).not.toContainText("$");
    await expect(main).not.toContainText("1150");

    // Another owner's places and stays never appear.
    await expect(owner.getByRole("navigation", { name: "Your places" })).not.toContainText("Nukuhau");
    await owner.goto("/portal/bookings?property=00000000-0000-4000-8000-000000000103");
    await expect(owner.getByRole("heading", { name: "Stays in" })).toBeVisible();
    await expect(owner.getByRole("main")).not.toContainText("Trade Me");
    await expect(owner.getByRole("navigation", { name: "Your places" }).getByRole("link", { name: ACACIA.name })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await phone.close();
  });
});
