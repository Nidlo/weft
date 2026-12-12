import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

/** Base URL of warp served with APP_ENV=testing. */
export const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000";

export type TestRole = "client" | "designer";

interface TestingLogin {
  id: string;
  email: string;
  isDesigner: boolean;
  isOnboarded: boolean;
}

/** Key the PWA's auth store persists under (src/lib/stores/auth.ts). */
const AUTH_STORE_KEY = "stitchhub-auth";

/**
 * Signs the browser in through warp's testing-only route, without a code.
 * The session cookie lands in the page's context, and a minimal user is
 * seeded into the persisted auth store so the PWA validates it with `me`
 * on the next navigation, the same way it does after a real sign-in.
 */
export async function loginDirectly(
  page: Page,
  options: { email: string; role?: TestRole; onboarded?: boolean },
): Promise<TestingLogin> {
  const response = await page.request.post(`${API_URL}/__testing/login`, {
    data: {
      email: options.email,
      role: options.role ?? "client",
      onboarded: options.onboarded ?? true,
    },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  const login = (await response.json()) as TestingLogin;

  const persisted = JSON.stringify({
    state: {
      user: {
        id: login.id,
        email: login.email,
        firstName: null,
        lastName: null,
        fullName: null,
        phone: "",
        avatarUrl: null,
        city: null,
        isDesigner: login.isDesigner,
        isOnboarded: login.isOnboarded,
      },
    },
    version: 0,
  });
  await page.addInitScript(
    ([key, value]) => window.localStorage.setItem(key, value),
    [AUTH_STORE_KEY, persisted] as const,
  );

  return login;
}

/** A unique address on the test domain, so runs never share a user. */
export function testEmail(prefix: string): string {
  const domain = process.env.E2E_TEST_EMAIL_DOMAIN ?? "test.nidlo.local";
  return `${prefix}-${randomUUID().slice(0, 12)}@${domain}`;
}
