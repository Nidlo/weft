import { expect, type Page } from "@playwright/test";
import { API_URL } from "./auth";

declare global {
  interface Window {
    __openedUrls?: string[];
  }
}

/**
 * Records the URLs the app opens in a new tab instead of leaving for
 * t.me or wa.me, so a spec can read the link the server made.
 */
export async function captureOpenedLinks(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__openedUrls = [];
    window.open = (url?: string | URL) => {
      window.__openedUrls!.push(String(url));
      return {} as Window;
    };
  });
}

/** The last URL the app opened in a new tab. */
export async function lastOpenedLink(page: Page): Promise<string> {
  await expect
    .poll(() => page.evaluate(() => window.__openedUrls?.length ?? 0))
    .toBeGreaterThan(0);
  return page.evaluate(() => window.__openedUrls!.at(-1)!);
}

/** A Ghana mobile number no other run uses, as digits with the country code. */
export function uniquePhoneDigits(): string {
  return `23324${String(Date.now()).slice(-7)}`;
}

/** Sends a Telegram update to warp's webhook through the testing route. */
async function telegramUpdate(
  page: Page,
  message: Record<string, unknown>,
  chatId: number
): Promise<void> {
  const response = await page.request.post(`${API_URL}/__testing/telegram`, {
    data: {
      update_id: Math.floor(Math.random() * 2 ** 31),
      message: {
        message_id: 1,
        from: { id: chatId, username: "e2e" },
        chat: { id: chatId, type: "private" },
        ...message,
      },
    },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
}

/** Sends one inbound WhatsApp text to warp's webhook through the testing route. */
export async function whatsappMessage(
  page: Page,
  from: string,
  text: string
): Promise<void> {
  const response = await page.request.post(`${API_URL}/__testing/whatsapp`, {
    data: {
      object: "whatsapp_business_account",
      entry: [
        {
          id: "waba",
          changes: [
            {
              field: "messages",
              value: {
                messages: [
                  {
                    from,
                    id: `wamid.${Date.now()}`,
                    type: "text",
                    text: { body: text },
                  },
                ],
              },
            },
          ],
        },
      ],
    },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
}

/**
 * On Settings > Phone & messaging apps, taps "Connect Telegram", then plays
 * the bot's side: Start with the link's token, then the user's own contact.
 */
export async function connectTelegram(
  page: Page,
  phoneDigits: string
): Promise<void> {
  const chatId = Number(phoneDigits.slice(-9));
  await page.getByRole("button", { name: "Connect Telegram" }).click();
  const link = new URL(await lastOpenedLink(page));
  expect(link.origin).toBe("https://t.me");

  await telegramUpdate(
    page,
    { text: `/start ${link.searchParams.get("start")}` },
    chatId
  );
  await telegramUpdate(
    page,
    { contact: { phone_number: phoneDigits, user_id: chatId } },
    chatId
  );
}

/** A status row ("Phone", "Telegram", "WhatsApp") on Settings > Phone & messaging apps. */
export function statusRow(page: Page, label: string) {
  return page
    .getByRole("listitem")
    .filter({ has: page.getByText(label, { exact: true }) });
}

/** The "Phone" status row. */
export function phoneRow(page: Page) {
  return statusRow(page, "Phone");
}

/**
 * Gives the signed-in client an order and sends them the real "order is now
 * Sewing" update through warp's testing route.
 */
export async function sendOrderUpdate(
  page: Page
): Promise<{ orderId: string; notificationId: string; link: string }> {
  const response = await page.request.post(`${API_URL}/__testing/notify`);
  expect(response.ok(), await response.text()).toBeTruthy();
  return response.json();
}
