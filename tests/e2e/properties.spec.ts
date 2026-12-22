import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";

import { clearMailbox, latestLoginLink } from "./mailbox";

/**
 * Milestone 3: the admin sets up a property (photo, booking link, on the website) and an
 * owner, invites the owner, and the owner opens their portal from the invite email, sees
 * only their property and enters their payout details. Archiving takes the property off
 * the website.
 */

const ADMIN = { email: "admin@example.test", password: "placekeeper-local-only" };
const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const OWNER_EMAIL = "e2e-owner@example.test";
const PROPERTY = { name: "E2E Lakeside Retreat", slug: "e2e-lakeside-retreat" };

// An 8x8 kawakawa-green PNG, enough for the browser to resize and upload.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGOQ87XGihiGlgQAMHgpgUq9R+oAAAAASUVORK5CYII=",
  "base64",
);

async function db<T>(fn: (client: pg.Client) => Promise<T>): Promise<T> {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

/** Test photos are removed through the Storage API (Supabase blocks deleting them with SQL). */
async function removeTestPhotos(paths: string[]) {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // CI sets the variables itself.
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key || paths.length === 0) return;
  await createClient(url, key, { auth: { persistSession: false } }).storage.from("property-photos").remove(paths);
}

async function cleanDatabase() {
  await db(async (client) => {
    const { rows } = await client.query<{ storage_path: string }>(
      `select ph.storage_path from public.property_photos ph
         join public.properties p on p.id = ph.property_id where p.slug like 'e2e-%'`,
    );
    await removeTestPhotos(rows.map((r) => r.storage_path));
    await client.query("delete from public.properties where slug like 'e2e-%'");
    await client.query("delete from public.owners where email like 'e2e-%@example.test'");
    await client.query("delete from auth.users where email like 'e2e-%@example.test'");
  });
}

async function logInAsAdmin(page: Page, next: string) {
  await page.goto(`/admin/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(new RegExp(`${next}$`));
}

test.beforeAll(cleanDatabase);
test.afterAll(cleanDatabase);

test("the admin sets up a property and an owner, and the invited owner sees only their place", async ({ browser, page, isMobile }) => {
  // The admin steps run once, on desktop; the owner's steps run on a phone-sized screen.
  test.skip(isMobile, "Admin set-up runs on desktop");
  test.setTimeout(120_000);
  await clearMailbox();

  // 1. A new property, on the website.
  await logInAsAdmin(page, "/admin/properties/new");
  const main = page.getByRole("main");
  await main.getByLabel("Name").fill(PROPERTY.name);
  const webAddress = main.getByLabel("Web address");
  await expect(webAddress).toHaveValue(PROPERTY.slug);
  // Typed or autofilled text is tidied; emptying the box hands it back to the name.
  await webAddress.fill("Lake House, Taupō");
  await expect(webAddress).toHaveValue("lake-house-taupo");
  await webAddress.fill("");
  await main.getByLabel("Name").fill(PROPERTY.name);
  await expect(webAddress).toHaveValue(PROPERTY.slug);
  await main.getByLabel("Street address").fill("1 E2E Road");
  await main.getByLabel("Suburb or area").fill("Acacia Bay");
  await main.getByLabel("Town").fill("Taupō");
  await main.getByLabel("Bedrooms").fill("3");
  await main.getByLabel("Sleeps").fill("6");
  await main.getByLabel("Description").fill("A test retreat by the lake.");
  await main.getByLabel("Highlights").fill("Lake views\nKayaks");
  await main.getByLabel("Show on the website").check();
  await main.getByRole("button", { name: "Add property" }).click();
  await expect(page).toHaveURL(/\/admin\/properties\/[0-9a-f-]{36}$/);
  const propertyId = page.url().split("/").pop()!;

  // 2. A photo, with its description.
  await main.locator('input[type="file"]').setInputFiles({ name: "deck.png", mimeType: "image/png", buffer: PNG });
  await main.getByLabel("Description of photo 1").fill("Deck over the lake");
  await main.getByRole("button", { name: "Upload photo" }).click();
  await expect(main.getByText("Photo added.")).toBeVisible();
  await expect(main.getByRole("img", { name: "Deck over the lake" })).toBeVisible();

  // 3. Fees (the GST part is shown) and an Airbnb link; a link to another site is refused.
  await main.getByLabel(/Management fee/).fill("18");
  await main.getByLabel(/Cleaning fee/).fill("120");
  await expect(main.getByText("Includes $15.65 GST, stored separately.")).toBeVisible();
  await main.getByRole("button", { name: "Save fees" }).click();
  await expect(main.getByText("Fees saved.")).toBeVisible();

  await main.getByLabel("Airbnb listing").fill("https://evil.example/rooms/1");
  await main.getByRole("button", { name: "Save booking links" }).click();
  await expect(main.getByText(/Paste the listing's Airbnb address/)).toBeVisible();
  await main.getByLabel("Airbnb listing").fill("https://www.airbnb.co.nz/rooms/e2e");
  await main.getByRole("button", { name: "Save booking links" }).click();
  await expect(main.getByText("Booking links saved.")).toBeVisible();

  // 4. The door code is stored encrypted.
  await main.getByRole("button", { name: "Show and edit" }).click();
  await main.getByLabel("Door or lockbox code").fill("2468");
  await main.getByRole("button", { name: "Save and hide" }).click();
  await expect(main.getByText("Access details saved (encrypted).")).toBeVisible();
  const [access] = await db(async (c) =>
    (await c.query("select door_code_encrypted from public.property_access where property_id = $1", [propertyId])).rows,
  );
  expect(access.door_code_encrypted).toMatch(/^v1:/);
  expect(access.door_code_encrypted).not.toContain("2468");

  // 5. The website shows it, with its photo and booking link.
  const visitor = await browser.newPage();
  await visitor.goto(`/properties/${PROPERTY.slug}`);
  await expect(visitor.getByRole("heading", { level: 1, name: PROPERTY.name })).toBeVisible();
  await expect(visitor.getByRole("img", { name: "Deck over the lake" })).toBeVisible();
  await expect(visitor.getByRole("link", { name: /Book on Airbnb/ })).toHaveAttribute("href", "https://www.airbnb.co.nz/rooms/e2e");
  await expect(visitor.getByText("1 E2E Road")).toHaveCount(0);
  await visitor.goto("/properties");
  await expect(visitor.getByRole("link", { name: PROPERTY.name, exact: true })).toBeVisible();

  // 6. A new owner, linked to the property, then invited.
  await page.goto("/admin/owners/new");
  await main.getByLabel("Name", { exact: true }).fill("E2E Owner");
  await main.getByLabel("Email").fill(OWNER_EMAIL);
  await main.getByRole("button", { name: "Add owner" }).click();
  await expect(page).toHaveURL(/\/admin\/owners\/[0-9a-f-]{36}$/);
  const ownerUrl = page.url();

  await page.goto(`/admin/properties/${propertyId}`);
  await main.getByRole("button", { name: "Add an owner" }).click();
  await main.getByLabel("Owner", { exact: true }).selectOption({ label: "E2E Owner" });
  await main.getByRole("button", { name: "Save owners" }).click();
  await expect(main.getByText(/Owners saved/)).toBeVisible();

  await page.goto(ownerUrl);
  await expect(main.getByText("Portal: Not invited")).toBeVisible();
  await main.getByRole("button", { name: "Invite to the portal" }).click();
  await expect(main.getByText(`Invite sent to ${OWNER_EMAIL}.`, { exact: false })).toBeVisible();

  // 7. The owner opens the invite on their phone and sees only their property.
  const phone = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  const owner = await phone.newPage();
  await owner.goto(await latestLoginLink(OWNER_EMAIL));
  await expect(owner).toHaveURL(/\/portal$/);
  await expect(owner.getByRole("heading", { level: 1 })).toContainText("E2E Owner");
  const places = owner.getByRole("region", { name: "Your places" });
  await expect(places.getByRole("link", { name: PROPERTY.name, exact: true })).toBeVisible();
  await expect(places).not.toContainText("Acacia Bay Lakefront");

  await places.getByRole("link", { name: PROPERTY.name, exact: true }).click();
  await expect(owner.getByText("18% of booking income")).toBeVisible();
  await expect(owner.getByText("2468")).toHaveCount(0);

  // Another owner's property is not found.
  await owner.goto("/portal/properties/00000000-0000-4000-8000-000000000101");
  await expect(owner.getByText(/could not be found|not found/i).first()).toBeVisible();

  // 8. They enter payout details and only ever see the last four digits.
  await owner.goto("/portal/profile");
  const ownerMain = owner.getByRole("main");
  await ownerMain.getByLabel("IRD number").fill("49091851");
  await ownerMain.getByRole("button", { name: "Save securely" }).click();
  await expect(ownerMain.getByText("That isn't a valid IRD number. Check the 8 or 9 digits.")).toBeVisible();
  await ownerMain.getByLabel("Bank account for payouts").fill("12-3456-0011223-001");
  await ownerMain.getByLabel("IRD number").fill("49091850");
  await ownerMain.getByRole("button", { name: "Save securely" }).click();
  await expect(ownerMain.getByText(/Saved securely/)).toBeVisible();
  await expect(ownerMain.getByText(/Saved: •••• 3001/)).toBeVisible();
  await expect(ownerMain.getByText(/Saved: •••• 1850/)).toBeVisible();
  await expect(ownerMain.getByText("0011223")).toHaveCount(0);
  await phone.close();

  // The admin's list now shows the owner as active.
  await page.goto("/admin/owners");
  await expect(main.getByRole("row", { name: /E2E Owner/ })).toContainText("Active");

  // 9. Archiving takes the property off the website.
  page.on("dialog", (d) => d.accept());
  await page.goto(`/admin/properties/${propertyId}`);
  await main.getByRole("button", { name: "Archive property" }).click();
  await expect(main.getByText(/Archived\. It's off the website/)).toBeVisible();
  // The first visit rebuilds the cached page (status 200 with the not-found text); after that it is a real 404.
  await visitor.goto(`/properties/${PROPERTY.slug}`);
  await expect(visitor.getByRole("heading", { name: "This page could not be found." })).toBeVisible();
  const gone = await visitor.goto(`/properties/${PROPERTY.slug}`);
  expect(gone?.status()).toBe(404);
  await visitor.goto("/properties");
  await expect(visitor.getByRole("link", { name: PROPERTY.name, exact: true })).toHaveCount(0);
});
