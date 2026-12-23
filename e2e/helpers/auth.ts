import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

/** Base URL of warp served with APP_ENV=testing. */
export const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000";

/** The PWA origin Playwright drives. */
const BASE_URL = "http://localhost:3000";

export type TestRole = "client" | "designer";

interface TestingLogin {
  id: string;
  email: string | null;
  phone: string | null;
  emailVerifiedAt: string | null;
  isDesigner: boolean;
  isOnboarded: boolean;
}

/** Must match warp's TEST_OTP_CODE. */
export const TEST_OTP_CODE = process.env.E2E_TEST_OTP_CODE ?? "424242";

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
  options: { email?: string; phone?: string; role?: TestRole; onboarded?: boolean },
): Promise<TestingLogin> {
  const response = await page.request.post(`${API_URL}/__testing/login`, {
    data: {
      email: options.email,
      phone: options.phone,
      role: options.role ?? "client",
      onboarded: options.onboarded ?? true,
    },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  const login = (await response.json()) as TestingLogin;
  await seedSignedInUser(page, login);

  return login;
}

/**
 * Seeds a minimal user into the persisted auth store so the PWA validates
 * it with `me` on the next navigation, as it does after a real sign-in.
 */
async function seedSignedInUser(page: Page, login: TestingLogin): Promise<void> {
  const persisted = JSON.stringify({
    state: {
      user: {
        id: login.id,
        email: login.email,
        emailVerifiedAt: login.emailVerifiedAt,
        firstName: null,
        lastName: null,
        fullName: null,
        phone: login.phone ?? "",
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
}

/** Types a 6-digit code into the verify page's digit boxes. */
export async function enterCode(page: Page, code = TEST_OTP_CODE): Promise<void> {
  await page.getByLabel("Digit 1 of 6").click();
  await page.keyboard.type(code);
}

/**
 * Signs in through the real sign-in page: "Continue with email", the
 * email, then the fixed test code. Ends on the page sign-in routes to.
 */
export async function loginWithEmail(page: Page, email: string): Promise<void> {
  await page.goto("/auth");
  await page.getByRole("link", { name: "Continue with email" }).click();
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send verification code" }).click();
  await expect(page).toHaveURL(/\/auth\/verify/);
  await enterCode(page);
}

/**
 * Signs in through warp's real Google sign-in mutation with a `test:`
 * token, which warp accepts only in its testing environment. The Google
 * popup itself is covered by the sign-in page's unit tests.
 */
export async function loginWithGoogle(page: Page, email: string): Promise<TestingLogin> {
  const response = await page.request.post(`${API_URL}/graphql`, {
    headers: { Origin: BASE_URL, Referer: `${BASE_URL}/` },
    data: {
      query:
        "mutation ($t: String!) { socialLogin(provider: \"google\", token: $t) { user { id email phone emailVerifiedAt isDesigner isOnboarded } } }",
      variables: { t: `test:${email}` },
    },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  const body = (await response.json()) as {
    data?: { socialLogin?: { user: TestingLogin } };
    errors?: unknown;
  };
  expect(body.errors, JSON.stringify(body.errors)).toBeUndefined();
  const user = body.data!.socialLogin!.user;
  await seedSignedInUser(page, user);

  return user;
}

/** Issues a one-time designer invite code through warp's testing route. */
export async function designerInviteCode(page: Page): Promise<string> {
  const response = await page.request.post(`${API_URL}/__testing/designer-invite`);
  expect(response.ok(), await response.text()).toBeTruthy();

  return ((await response.json()) as { code: string }).code;
}

/** A unique address on the test domain, so runs never share a user. */
export function testEmail(prefix: string): string {
  const domain = process.env.E2E_TEST_EMAIL_DOMAIN ?? "test.nidlo.local";
  return `${prefix}-${randomUUID().slice(0, 12)}@${domain}`;
}
