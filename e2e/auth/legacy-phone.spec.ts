import { test, expect } from "@playwright/test";
import { loginDirectly, TEST_OTP_CODE, testEmail } from "../helpers/auth";

test("the phone page sends visitors to /auth while phone sign-in is off", async ({ page }) => {
  await page.goto("/auth/phone");

  await expect(page).toHaveURL(/\/auth$/);
  await expect(page.getByRole("link", { name: /sign in with your phone/i })).toHaveCount(0);
});

test("a phone-only account must add an email before using the app", async ({ page }) => {
  const phone = `+23324${Math.floor(1_000_000 + Number(Date.now() % 9_000_000))}`;
  await loginDirectly(page, { phone, onboarded: true });

  await page.goto("/orders");
  await expect(page).toHaveURL(/\/auth\/add-email/);

  await page.getByLabel("Email address").fill(testEmail("legacy"));
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel(/Enter the code sent to/).fill(TEST_OTP_CODE);
  await page.getByRole("button", { name: "Verify" }).click();

  await expect(page).toHaveURL(/\/dashboard/);
});
