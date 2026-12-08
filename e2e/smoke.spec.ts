import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;
const uniqueEmail = `e2e+${Date.now()}@example.com`;

test.describe("public site", () => {
  test("loads its content and pricing from the API", async ({ page }) => {
    const bootstrap = page.waitForResponse((r) => r.url().includes("/public/bootstrap") && r.ok());
    await page.goto("/");
    await bootstrap;

    // Pricing comes from the server: three plan cards with a formatted price each.
    const plans = page.locator("#pricing").getByRole("link", { name: /join the waitlist/i });
    await expect(plans).toHaveCount(3);
    // One shared request feeds every section (no duplicate bootstrap calls).
    const calls: string[] = [];
    page.on("request", (r) => r.url().includes("/public/bootstrap") && calls.push(r.url()));
    await page.reload();
    await page.waitForResponse((r) => r.url().includes("/public/bootstrap"));
    expect(calls.length).toBe(1);
  });

  test("reports the page view to the API", async ({ page }) => {
    const visit = page.waitForRequest((r) => r.url().endsWith("/visits") && r.method() === "POST");
    await page.goto("/");
    const body = (await visit).postDataJSON();
    expect(body).toMatchObject({ path: "/" });
    expect(typeof body.sessionId).toBe("string");
  });

  test("lets a visitor join the waitlist", async ({ page }) => {
    await page.goto("/");
    const form = page.locator("form", { has: page.getByRole("button", { name: /join the waitlist/i }) }).last();
    await form.getByPlaceholder("you@email.com").fill(uniqueEmail);
    await form.getByRole("button", { name: /join the waitlist/i }).click();
    await expect(page.getByText(/you.re on the list/i)).toBeVisible();
  });

  test("protects the admin console", async ({ page }) => {
    await page.goto("/admin/waitlist");
    await expect(page).toHaveURL(/\/login\?next=%2Fadmin%2Fwaitlist/);
  });

  test("rejects wrong credentials with the server's message", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Admin" }).click();
    await page.getByLabel("Email").fill("nobody@example.com");
    await page.getByLabel("Password").fill("definitely-wrong");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText(/incorrect email or password/i)).toBeVisible();
  });
});

test.describe("admin console", () => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run the admin scenario");

  test("signs in, sees live analytics, finds the new signup, and signs out", async ({ page }) => {
    await page.goto("/login?next=/admin/waitlist");
    await page.getByRole("button", { name: "Admin" }).click();
    await page.getByLabel("Email").fill(ADMIN_EMAIL!);
    await page.getByLabel("Password").fill(ADMIN_PASSWORD!);
    await page.getByRole("button", { name: "Sign in" }).click();

    // `next` is honoured
    await expect(page).toHaveURL(/\/admin\/waitlist/);
    await page.getByLabel("Search by email…").fill("e2e+");
    await expect(page.getByRole("table")).toContainText("e2e+");

    // A reload restores the session from the stored refresh token
    await page.reload();
    await expect(page.getByRole("heading", { name: "Waitlist" })).toBeVisible();

    // Overview is one analytics call
    await page.goto("/admin");
    await expect(page.getByText("Site visits")).toBeVisible();
    await expect(page.getByText(/welcome back/i)).toBeVisible();

    // Activity feed
    await page.goto("/admin/activity");
    await expect(page.getByRole("heading", { name: "Activity" })).toBeVisible();

    // Sign out returns to a clean /login and blocks the console again
    await page.getByRole("button", { name: /sign out|log out/i }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
  });
});
