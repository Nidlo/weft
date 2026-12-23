import { test, expect } from "@playwright/test";
import { loginDirectly, testEmail } from "../helpers/auth";
import { sendOrderUpdate } from "../helpers/messaging";

test("an order update shows in the bell and opens the order, and so does its link", async ({
  page,
}) => {
  await loginDirectly(page, { email: testEmail("deeplink") });
  const { orderId, link } = await sendOrderUpdate(page);

  await page.goto("/dashboard");
  await page
    .getByRole("link", { name: /^Notifications, \d+ unread$/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/notifications$/);
  await page
    .getByRole("button", { name: /Order NID-[0-9A-F]{8} is now Sewing/ })
    .click();
  await expect(page).toHaveURL(new RegExp(`/orders/${orderId}$`));

  await page.goto(link);
  await expect(page).toHaveURL(new RegExp(`/orders/${orderId}$`));
});
