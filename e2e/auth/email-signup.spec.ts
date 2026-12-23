import { test, expect } from "@playwright/test";
import {
  designerInviteCode,
  loginWithEmail,
  loginWithGoogle,
  testEmail,
} from "../helpers/auth";

test("a new client signs up by email and reaches client onboarding", async ({
  page,
}) => {
  await loginWithEmail(page, testEmail("client"));

  await expect(page).toHaveURL(/\/auth\/role/);
  await page.getByRole("button", { name: "Decline" }).click();
  await page.getByText("I want clothes made").click();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/onboarding\/client/);
});

test("a new designer signs up by email with an invite and reaches designer onboarding", async ({
  page,
}) => {
  const code = await designerInviteCode(page);
  await loginWithEmail(page, testEmail("designer"));

  await expect(page).toHaveURL(/\/auth\/role/);
  await page.getByRole("button", { name: "Decline" }).click();
  await page.getByText("I'm a designer").click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Invite code").fill(code);
  await page.getByRole("button", { name: "Continue as designer" }).click();

  await expect(page).toHaveURL(/\/onboarding$/);
});

test("a Google sign-in for a new account lands on role selection", async ({
  page,
}) => {
  const user = await loginWithGoogle(page, testEmail("google"));
  expect(user.isOnboarded).toBe(false);

  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/auth\/role/);
});
