import { test, expect } from "@playwright/test";
import { loginDirectly, testEmail } from "../helpers/auth";
import {
  captureOpenedLinks,
  lastOpenedLink,
  phoneRow,
  statusRow,
  uniquePhoneDigits,
  whatsappMessage,
} from "../helpers/messaging";

test("a user verifies their phone by sending one WhatsApp message", async ({
  page,
}) => {
  await captureOpenedLinks(page);
  await loginDirectly(page, { email: testEmail("whatsapp") });
  await page.goto("/settings/messaging");

  await page.getByRole("button", { name: "Verify on WhatsApp" }).click();
  const link = new URL(await lastOpenedLink(page));
  expect(link.origin).toBe("https://wa.me");
  const text = link.searchParams.get("text") ?? "";
  expect(text).toMatch(/^VERIFY [A-Z2-7]{8}$/);

  const phone = uniquePhoneDigits();
  await whatsappMessage(page, phone, text);

  await expect(phoneRow(page)).toContainText(`+${phone}`, { timeout: 15_000 });
  await expect(statusRow(page, "WhatsApp")).not.toContainText("Not connected");
});
