import { expect, test } from "@playwright/test";

import { clearMailbox, countMessagesTo, latestLoginLink } from "./mailbox";

// Sample logins from supabase/seed.sql (local only).
const ADMIN = { email: "admin@example.test", password: "placekeeper-local-only" };
const OWNER1 = "owner1@example.test";

test.describe("signed-out visitors", () => {
  test("are sent to the admin login from admin pages", async ({ page }) => {
    await page.goto("/admin/owners");
    await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fowners$/);
    await expect(page.getByRole("heading", { name: "Admin login" })).toBeVisible();
  });

  test("are sent to the owner login from portal pages", async ({ page }) => {
    await page.goto("/portal/statements");
    await expect(page).toHaveURL(/\/login\?next=%2Fportal%2Fstatements$/);
    await expect(page.getByRole("heading", { name: "Owner login" })).toBeVisible();
  });
});

test.describe("admin", () => {
  test("a wrong password is refused", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill("not-the-password-1");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("status")).toContainText("don't match an admin login");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("logs in with a password, sees everything, and logs out", async ({ page, isMobile }) => {
    await page.goto("/admin/login?next=%2Fadmin%2Fleads");
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill(ADMIN.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/admin\/leads$/);

    await page.goto("/admin");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Kia ora");
    await expect(page.getByRole("main").getByText("Properties", { exact: true }).locator("..")).toContainText("6");

    // Logged-in admins skip the login page.
    await page.goto("/admin/login");
    await expect(page).toHaveURL(/\/admin$/);

    if (isMobile) await page.getByRole("button", { name: "Menu" }).click();

    // The menu opens the public website in a new tab.
    const [website] = await Promise.all([
      page.waitForEvent("popup"),
      page.getByRole("link", { name: "View live website" }).click(),
    ]);
    await expect(website).toHaveURL("/");
    await website.close();

    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL("/");
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});

test.describe("owner", () => {
  test.beforeEach(async () => {
    await clearMailbox();
  });

  test("logs in with an email link and sees only their own places", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(OWNER1);
    await page.getByRole("button", { name: "Send me a login link" }).click();
    await expect(page.getByRole("status")).toContainText("a login link is on its way");

    const link = await latestLoginLink(OWNER1);
    await page.goto(link);
    await expect(page).toHaveURL(/\/portal$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Hana Walker");

    const places = page.getByRole("region", { name: "Your places" });
    await expect(places).toContainText("Acacia Bay Lakefront");
    await expect(places).toContainText("Kinloch Family Bach");
    await expect(places).toContainText("Ponsonby Garden Studio");
    await expect(places).not.toContainText("Onetangi");
    await expect(places).not.toContainText("Nukuhau");

    // An owner can't open the admin portal.
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/portal$/);

    // A login link works once.
    await page.getByRole("link", { name: "Profile" }).first().click();
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL("/");
    await page.goto(link);
    await expect(page).toHaveURL(/\/login\?error=link$/);
    await expect(page.getByRole("status")).toContainText("expired or was already used");
  });

  test("an unknown email gets the same reply and no email", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("nobody@example.test");
    await page.getByRole("button", { name: "Send me a login link" }).click();
    await expect(page.getByRole("status")).toContainText("a login link is on its way");
    await page.waitForTimeout(1500);
    expect(await countMessagesTo("nobody@example.test")).toBe(0);
  });
});
