import { test, expect } from "@playwright/test";
import { loginDirectly, testEmail } from "../helpers/auth";

test("an onboarded client signed in directly stays on the dashboard", async ({ page }) => {
  await loginDirectly(page, { email: testEmail("client"), role: "client" });

  await page.goto("/dashboard");

  await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Orders" })).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard/);
});

test("a visitor who is not signed in is sent to sign in", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/auth/);
});
