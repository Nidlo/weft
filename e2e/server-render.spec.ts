import { test, expect } from "@playwright/test";

// Page bodies must be in the server's HTML, not only after JavaScript runs:
// search engines, link previews and slow phones read that HTML first.
const PAGES = [
  { path: "/", text: /clothes made the way you want/i, tag: "h1" },
  { path: "/privacy", text: /privacy policy/i, tag: "h1" },
  { path: "/terms", text: /terms of service/i, tag: "h1" },
  { path: "/search", text: /find your designer/i, tag: "h1" },
];

for (const { path, text, tag } of PAGES) {
  test(`server HTML for ${path} contains the page body`, async ({
    request,
  }) => {
    const response = await request.get(path);
    expect(response.ok()).toBeTruthy();

    const html = await response.text();
    const heading = html.match(
      new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)
    );

    expect(
      heading,
      `no <${tag}> in the server HTML for ${path}`
    ).not.toBeNull();
    expect(heading?.[1].replace(/<[^>]+>/g, "")).toMatch(text);
  });
}

test.describe("with JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("the home page heading is in the document", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1").first()).toHaveCount(1);
  });
});
