import { expect, test, type Page } from "@playwright/test";
import pg from "pg";

import { clearMailbox, latestLoginLink } from "./mailbox";

/**
 * Team users: an admin adds one, who sets a password from the invite email and logs in
 * with it. Turning their access off signs them out at once; turning it on lets them back.
 */

const ADMIN = { email: "admin@example.test", password: "placekeeper-local-only" };
const USER = { name: "E2E Teammate", email: "e2e-team@example.test", password: "e2e-teammate-password-1" };
const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

async function cleanDatabase() {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    await client.query("delete from auth.users where email = $1", [USER.email]);
  } finally {
    await client.end();
  }
}

async function logIn(page: Page, { email, password }: { email: string; password: string }) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

test.beforeAll(cleanDatabase);
test.afterAll(cleanDatabase);

test("an admin adds a team user, turns their access off and turns it on again", async ({ browser, page, isMobile }) => {
  test.skip(isMobile, "Admin set-up runs on desktop");
  test.setTimeout(120_000);
  await clearMailbox();

  // 1. Add the user, from the menu.
  await logIn(page, ADMIN);
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: "Users" }).click();
  await page.getByRole("link", { name: "Add a user" }).click();
  const main = page.getByRole("main");
  await main.getByLabel("Name").fill(USER.name);
  await main.getByLabel("Email").fill(USER.email);
  await main.getByRole("button", { name: "Add user and send invite" }).click();
  await expect(main.getByRole("heading", { level: 1, name: USER.name })).toBeVisible();
  await expect(main.getByText(/^Invited \d\d\/\d\d\/\d{4}$/)).toBeVisible();
  const userUrl = page.url();

  // 2. They open the invite, choose a password and land on the dashboard.
  const theirs = await browser.newContext();
  const their = await theirs.newPage();
  await their.goto(await latestLoginLink(USER.email));
  await expect(their).toHaveURL(/\/admin\/password\?welcome=1$/);
  await their.getByLabel("New password").fill(USER.password);
  await their.getByLabel("Type it again").fill("something-else-1");
  await their.getByRole("button", { name: "Save password" }).click();
  await expect(their.getByText("The passwords don't match.")).toBeVisible();
  await their.getByLabel("Type it again").fill(USER.password);
  await their.getByRole("button", { name: "Save password" }).click();
  await expect(their).toHaveURL(/\/admin$/);
  await expect(their.getByRole("heading", { level: 1 })).toContainText("Kia ora");

  // 3. The password works.
  await their.getByRole("button", { name: "Log out" }).click();
  await expect(their).toHaveURL("/");
  await logIn(their, USER);
  await expect(their).toHaveURL(/\/admin$/);

  // 4. The same email can't be added twice.
  await page.goto("/admin/users/new");
  await main.getByLabel("Name").fill("Someone else");
  await main.getByLabel("Email").fill(USER.email);
  await main.getByRole("button", { name: "Add user and send invite" }).click();
  await expect(main.getByRole("status")).toContainText("already a PlaceKeeper login");

  // 5. Access off: signed out on their next click, and the password is refused.
  await page.goto(userUrl);
  await expect(main.getByText("Active", { exact: true })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await main.getByRole("button", { name: "Turn off access" }).click();
  await expect(main.getByText(/^Access off since/)).toBeVisible();
  await their.goto("/admin/owners");
  await expect(their).toHaveURL(/\/login/);
  await logIn(their, USER);
  await expect(their.getByRole("status")).toContainText("don't match an admin login");

  // 6. Access on: the same password works again.
  await main.getByRole("button", { name: "Turn access back on" }).click();
  await expect(main.getByText("Active", { exact: true })).toBeVisible();
  await logIn(their, USER);
  await expect(their).toHaveURL(/\/admin$/);
  await theirs.close();

  // 7. An admin can't turn off their own access.
  await page.goto("/admin/users");
  await main.getByRole("link", { name: "Sample Admin" }).click();
  await expect(main.getByRole("link", { name: "Change your password" })).toBeVisible();
  await expect(main.getByRole("button", { name: "Turn off access" })).toHaveCount(0);
});
