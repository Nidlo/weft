import { test, expect } from "@playwright/test";
import { loginDirectly, testEmail } from "../helpers/auth";
import {
  captureOpenedLinks,
  connectTelegram,
  phoneRow,
  uniquePhoneDigits,
} from "../helpers/messaging";

test("a notification choice is saved and survives a reload", async ({
  page,
}) => {
  await captureOpenedLinks(page);
  await loginDirectly(page, { email: testEmail("prefs") });
  await page.goto("/settings/messaging");
  const phone = uniquePhoneDigits();
  await connectTelegram(page, phone);
  await expect(phoneRow(page)).toContainText(`+${phone}`, { timeout: 15_000 });

  await page.goto("/notifications/preferences");
  const offers = page.getByRole("switch", {
    name: "News and offers by Telegram",
  });
  await expect(offers).not.toBeChecked();
  await offers.click();
  await expect(offers).toBeChecked();
  await expect(page.getByLabel("Saving")).toHaveCount(0);

  await page.reload();

  await expect(
    page.getByRole("switch", { name: "News and offers by Telegram" })
  ).toBeChecked();
});
