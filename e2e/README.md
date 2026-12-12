# End-to-end tests

Two groups:

- **Public** (`yarn test:e2e`): pages that need only the PWA. Projects `chromium` and `Mobile Chrome`.
- **Auth** (`yarn test:e2e:auth`): flows that need a signed-in user. Project `auth`, specs under `e2e/auth/`. These need warp running in its testing environment, because they use warp's testing-only helper routes (`/__testing/*`), which exist only when `APP_ENV=testing`.

## Running the auth group

1. Start warp against the testing database (`stitchhub_testing`, never the dev database). Use PHP's built-in server from `public/` rather than `php artisan serve`, which passes only some environment variables to its child process:

   ```bash
   cd ../warp
   php artisan migrate --env=testing
   cd public
   APP_ENV=testing CACHE_STORE=array CORS_ALLOWED_ORIGINS=http://localhost:3000 \
     php -S 127.0.0.1:8000 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php
   ```

   `CORS_ALLOWED_ORIGINS` lets the browser call warp from the PWA origin. `CACHE_STORE=array` keeps rate-limit counters from piling up across runs.

2. Run the specs. Playwright builds the PWA with `NEXT_PUBLIC_API_URL` set to `$E2E_API_URL/graphql` unless you set it yourself:

   ```bash
   cd ../weft
   yarn test:e2e:auth
   ```

Environment variables read by the helpers:

| Variable | Default | Meaning |
|---|---|---|
| `E2E_API_URL` | `http://localhost:8000` | warp base URL |
| `E2E_TEST_EMAIL_DOMAIN` | `test.nidlo.local` | must match warp's `TEST_EMAIL_DOMAIN` |
| `E2E_TEST_OTP_CODE` | `424242` | must match warp's `TEST_OTP_CODE` |

## Helpers

`e2e/helpers/auth.ts`:

- `loginDirectly(page, { email | phone, role, onboarded })` signs the browser in without a code; with `phone`, as a phone-only account.
- `loginWithEmail(page, email)` signs in through `/auth` > "Continue with email" and the test code.
- `loginWithGoogle(page, email)` signs in through warp's Google sign-in with a `test:` token (testing environment only).
- `designerInviteCode(page)` issues a one-time designer invite.
- `enterCode(page, code?)` types a code into the verify page.
- `testEmail(prefix)` returns a unique address on the test domain.
