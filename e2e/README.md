# End-to-end tests

Two groups:

- **Public** (`yarn test:e2e`): pages that need only the PWA. Projects `chromium` and `Mobile Chrome`.
- **Auth** (`yarn test:e2e:auth`): flows that need a signed-in user. Project `auth`, specs under `e2e/auth/`. These need warp running in its testing environment, because they use warp's testing-only helper routes (`/__testing/*`), which exist only when `APP_ENV=testing`.

## Running the auth group

1. Start warp against the testing database (`stitchhub_testing`, never the dev database):

   ```bash
   cd ../warp
   php artisan migrate --env=testing
   php artisan serve --env=testing --port=8000
   ```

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

## Helpers

`e2e/helpers/auth.ts`:

- `loginDirectly(page, { email, role, onboarded })` signs the browser in without a code.
- `testEmail(prefix)` returns a unique address on the test domain.
