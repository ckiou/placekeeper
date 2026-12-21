import { expect, test, type Page } from "@playwright/test";
import pg from "pg";

import { clearMailbox, latestLoginLink } from "./mailbox";

/**
 * Milestone 5: the admin prepares November's drafts, enters a missing stay's amounts, adds
 * an adjustment and issues Hana's statement. Hana (on a phone) sees it with the same net
 * payable and downloads the PDF; another owner gets "not found" for both.
 */

const ADMIN = { email: "admin@example.test", password: "placekeeper-local-only" };
const OWNER1 = "owner1@example.test"; // Hana Walker
const OWNER2 = "owner2@example.test"; // Tom and Priya Lee
const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const ORG = "00000000-0000-4000-8000-000000000001";
const ACACIA = "00000000-0000-4000-8000-000000000101";
const MONTH = "2026-11";
const GUEST = "Aroha";
const ADJUSTMENT = "Plumber, leaking tap";

async function cleanDatabase() {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    // Issued statements can't be deleted (a trigger keeps them): only this test's local
    // clean-up turns triggers off, as the database superuser.
    await client.query("begin");
    await client.query("set local session_replication_role = replica");
    await client.query(
      "delete from public.statement_lines where statement_id in (select id from public.statements where period_month = $1)",
      [`${MONTH}-01`],
    );
    await client.query("delete from public.statements where period_month = $1", [`${MONTH}-01`]);
    await client.query("delete from storage.objects where bucket_id = 'statements'");
    await client.query("commit");
    await client.query("delete from public.bookings where guest_first_name = $1", [GUEST]);
    // A November stay at Acacia Bay without amounts yet.
    await client.query(
      `insert into public.bookings (organisation_id, property_id, source, status, check_in, check_out, guest_first_name)
       values ($1, $2, 'manual', 'confirmed', '2026-11-05', '2026-11-09', $3)`,
      [ORG, ACACIA, GUEST],
    );
  } finally {
    await client.end();
  }
}

async function removeTestBooking() {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    await client.query("delete from public.bookings where guest_first_name = $1", [GUEST]);
  } finally {
    await client.end();
  }
}

async function ownerLogIn(page: Page, email: string) {
  await clearMailbox();
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a login link" }).click();
  await expect(page.getByRole("status")).toContainText("a login link is on its way");
  await page.goto(await latestLoginLink(email));
  await expect(page).toHaveURL(/\/portal$/);
}

test.describe("statements", () => {
  test.skip(({ isMobile }) => isMobile, "The admin side runs on desktop; the owner check opens its own phone-sized page.");
  test.describe.configure({ mode: "serial" });
  test.beforeAll(cleanDatabase);
  test.afterAll(removeTestBooking);

  test("admin prepares, adjusts and issues; the owner sees and downloads it, nobody else can", async ({ page, browser }) => {
    page.on("dialog", (dialog) => dialog.accept());

    await page.goto("/admin/login?next=%2Fadmin%2Fstatements");
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill(ADMIN.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/admin\/statements$/);

    // Prepare November's drafts: Aroha's stay has no amounts yet.
    await page.goto(`/admin/statements?month=${MONTH}`);
    await page.getByRole("button", { name: "Prepare drafts for November 2026" }).click();
    await expect(page.getByRole("status").filter({ hasText: "drafts ready" })).toContainText("3 drafts ready");
    await expect(page.getByText("1 stay needs its amounts")).toBeVisible();

    // Enter them on the booking.
    await page.getByRole("link", { name: `Enter amounts: Acacia Bay Lakefront, ${GUEST} (Manual)` }).click();
    const amounts = page.getByRole("region", { name: "Amounts" });
    await amounts.getByLabel("Total paid by the guest (NZD)").fill("920.00");
    await amounts.getByRole("button", { name: "Save amounts" }).click();
    await expect(amounts.getByRole("status")).toBeVisible();

    // Hana's draft: refresh it, add an adjustment, issue.
    await page.goto(`/admin/statements?month=${MONTH}`);
    await expect(page.getByText("stay needs its amounts")).toHaveCount(0);
    await page.getByRole("link", { name: "Hana Walker" }).click();
    await expect(page).toHaveURL(/\/admin\/statements\/[0-9a-f-]{36}$/);
    const statementUrl = page.url();
    const id = statementUrl.split("/").pop()!;
    await page.getByRole("button", { name: "Refresh from bookings" }).click();
    await expect(page.getByRole("main")).toContainText(`Accommodation, ${GUEST} (Manual), excl. GST`);

    const adjustment = page.getByRole("region", { name: "Add an adjustment" });
    await adjustment.getByLabel("Property").selectOption({ label: "Acacia Bay Lakefront" });
    await adjustment.getByLabel("Description").fill(ADJUSTMENT);
    await adjustment.getByLabel("Amount including GST ($)").fill("230");
    await adjustment.getByRole("button", { name: "Add adjustment" }).click();
    await expect(adjustment.getByRole("status")).toContainText("Adjustment added");
    await expect(page.getByRole("main")).toContainText(ADJUSTMENT);
    await expect(page.getByRole("main")).toContainText("-$230.00");

    await page.getByRole("button", { name: "Issue statement" }).click();
    await expect(page.getByRole("button", { name: "Issue statement" })).toHaveCount(0);
    await expect(page.getByRole("main")).toContainText("PK-2026-11-0001");
    // No email account locally: the page says so and offers to send it.
    await expect(page.getByRole("main")).toContainText("Not emailed");
    await expect(page.getByRole("button", { name: "Send email" })).toBeVisible();
    const net = (await page.getByRole("definition").last().textContent())!.trim();
    expect(net).toMatch(/^-?\$[\d,]+\.\d{2}$/);

    const adminPdf = await page.request.get(`/admin/statements/${id}/pdf`);
    expect(adminPdf.status()).toBe(200);
    expect((await adminPdf.body()).subarray(0, 4).toString()).toBe("%PDF");

    // Hana, on a phone.
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const owner = await phone.newPage();
    await ownerLogIn(owner, OWNER1);
    await expect(owner.getByRole("main")).toContainText("Latest statement, November 2026");
    await expect(owner.getByRole("main")).toContainText(net);
    await owner.getByRole("link", { name: "See the statement" }).click();
    await expect(owner.getByRole("heading", { level: 1 })).toHaveText("November 2026");
    await expect(owner.getByRole("main")).toContainText("PK-2026-11-0001");
    await expect(owner.getByRole("main")).toContainText(ADJUSTMENT);
    await expect(owner.getByRole("definition").last()).toHaveText(net);
    const ownerPdf = await owner.request.get(`/portal/statements/${id}/pdf`);
    expect(ownerPdf.status()).toBe(200);
    expect(ownerPdf.headers()["content-type"]).toBe("application/pdf");
    expect((await ownerPdf.body()).subarray(0, 4).toString()).toBe("%PDF");
    await phone.close();

    // Another owner: not found, for the page and the file.
    const other = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const owner2 = await other.newPage();
    await ownerLogIn(owner2, OWNER2);
    await owner2.goto(`/portal/statements/${id}`);
    await expect(owner2.getByText(/could not be found|not found/i).first()).toBeVisible();
    await expect(owner2.getByText("PK-2026-11-0001")).toHaveCount(0);
    expect((await owner2.request.get(`/portal/statements/${id}/pdf`)).status()).toBe(404);
    await owner2.goto("/portal/statements");
    await expect(owner2.getByRole("heading", { level: 1, name: "Statements" })).toBeVisible();
    await expect(owner2.getByText("PK-2026-11-0001")).toHaveCount(0);
    await other.close();
  });
});
