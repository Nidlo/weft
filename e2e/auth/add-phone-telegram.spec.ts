import { test, expect } from "@playwright/test";
import { loginDirectly, testEmail } from "../helpers/auth";
import {
  captureOpenedLinks,
  connectTelegram,
  phoneRow,
  statusRow,
  uniquePhoneDigits,
} from "../helpers/messaging";

test("a user verifies their phone by sharing it with the Telegram bot", async ({
  page,
}) => {
  await captureOpenedLinks(page);
  await loginDirectly(page, { email: testEmail("telegram") });
  await page.goto("/settings/messaging");
  await expect(phoneRow(page)).toContainText("Not verified yet");

  const phone = uniquePhoneDigits();
  await connectTelegram(page, phone);

  await expect(phoneRow(page)).toContainText(`+${phone}`, { timeout: 15_000 });
  await expect(statusRow(page, "Telegram")).not.toContainText("Not connected");
});
