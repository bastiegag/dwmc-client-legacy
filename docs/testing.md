# Frontend Testing

## Bundle profiling

Run `npm run profile:build` to build the production bundle and report JavaScript/CSS asset counts, raw sizes, and per-asset gzip/Brotli estimates. The report lists the largest assets, checks JavaScript against Vite's configured 500 kB warning threshold, follows the Vite manifest to measure the initial static dependency closure and each route's additional static assets, and summarizes shared vendor chunks and emitted module contributions.

Route sizes exclude nested dynamic imports, and gzip/Brotli values are estimates for each asset independently—not measured network transfers. Keep build-time environment configuration consistent when comparing revisions; for example, missing Supabase configuration can let production tree shaking remove the Supabase SDK and make a baseline incomparable.

## Stack and Layers

- **Vitest** runs unit, component, and integration tests.
- **Testing Library** exercises React through user-visible behavior.
- **MSW** supplies network mocks for tests and Storybook.
- **Playwright** covers browser workflows and accessibility checks.
- **Storybook** documents reusable component states; it does not replace tests.

Unit, hook, component, and integration tests are colocated beside the source
files they cover. Component tests use `ComponentName.test.tsx`; hooks follow
their source filename, and utility tests use the source utility filename with a
`.test.ts` suffix. Storybook stories remain beside their components. Shared
fixtures, MSW handlers, and test utilities remain under `src/test/`; browser
workflow tests remain under `e2e/`.

Storybook interaction tests use the deterministic API origin
`http://localhost:8787`, configured in `.storybook/main.ts` and
`vitest.config.ts`. Story-specific MSW handlers must match that origin and the
API paths used by `apiClient`; do not assume the development proxy path `/api/v1`
when mocking Storybook requests.

Authentication browser tests use deterministic Supabase response routes from
`e2e/auth-fixtures.ts`. The fixture also mocks the protected summary, account, and
section requests needed to render authenticated pages. Keep protected API mocks
explicit and add a handler for each endpoint a workflow needs; do not globally
bypass unexpected `/api` requests.

Playwright uses isolated configurations for Signup: the full suite runs with
`VITE_FEATURE_SIGNUP=true` on port 5183, while
`npm run test:e2e:signup-disabled` runs
`e2e/signup-disabled.spec.ts` with it `false` on port 5184. The environment is
explicit in `playwright.config.ts` and
`playwright.signup-disabled.config.ts`; stop other servers using these ports
before running E2E tests. Storybook sets Signup enabled for authentication
interaction stories, while LoginForm stories explicitly show both link states.
Unit tests cover the centralized flag parser and service guard without relying
on a developer's local `.env` values.

The production-preview regression suite runs
`npm run test:e2e:production` with `playwright.production.config.ts`. It serves
the existing `dist/` build with Vite Preview on port 5185 and tests desktop and
Pixel 5 Chromium viewports; it never starts the development server and does not
rebuild the app. Build first with deterministic non-secret values
(`VITE_APP_URL=http://localhost:5185`,
`VITE_API_URL=/api/v1`,
`VITE_SUPABASE_URL=https://example.supabase.co`,
`VITE_SUPABASE_ANON_KEY=test-anon-key`, and
`VITE_FEATURE_SIGNUP=false`). The CI workflow builds with these settings before
running the production-preview smoke tests.

The authentication E2E boundary includes successful login, anonymous-only route
redirects, logout protection and cache isolation, invalid and valid password
recovery links, and authenticated API page rendering. Password recovery tests use
a JWT-shaped fixture token and the same token in the mocked session and callback
hash so the browser lifecycle remains deterministic.

## What to Test

Unit-test pure month/date utilities, formatters, storage helpers, schemas, and transformations. Component and integration tests should cover forms, loading/error/empty states, navigation, dialog flows, query behavior, contextual actions, and API-error presentation. End-to-end tests should cover important authenticated workflows such as sign-in, transaction and budget entry, month navigation, responsive navigation, and the contextual action. Transactions Overview browser coverage should exercise aggregate rendering, filter-preserving History navigation, retry behavior, mutation refresh, and mobile overflow.
Date-only values use the shared local-calendar helpers in `src/shared/date`; test local date formatting, month boundaries, and remembered transaction dates without parsing `YYYY-MM-DD` strings as UTC timestamps.
Dashboard tests should verify that the current local month drives summary data regardless of URL month parameters, that obsolete Dashboard month parameters are removed without dropping unrelated parameters, and that month rollover updates without polling.
Dashboard coverage should also verify independent monthly-summary, account, and
budget loading/error states; current account balance versus monthly cash flow;
budget totals and visual clamping; savings-goal progress; zero monthly activity
with existing financial data; and cached data after background failures. Verify
the Dashboard reuses Accounts and Budgets query keys, makes no budget-section or
Overview/history request for its summary, and does not duplicate the account
request when transaction options open. Playwright should check the Dashboard
links, cross-page financial totals, transaction dialog behavior, and mobile
overflow.

Category and Section tests should also cover cursor-page consumption,
protected system records, reassignment when deleting categories or sections,
contextual category creation, keyboard focus management for edit dialogs and
delete confirmations, and delete actions being available only from edit forms.

Transaction form tests should cover deleted account relations in historical
transactions, including transfers with one or both account relations missing.
The form should retain unchanged missing relations during edits without
requiring users to select a replacement.

Transactions Overview tests should verify its strict aggregate API request,
normalized month/filter query keys, backend totals and type counts, date-only
daily chart/table values, nullable category metadata, zero and filtered-empty
states, and initial versus background request failures. Verify that Overview
reports its count from the aggregate response without issuing a History list
query, and that transaction/category/section mutations invalidate Overview
queries where their data or metadata can change.

Account form tests should cover positive, negative, and zero current balances;
metadata-only edits that omit the balance; optional positive goals on any
account; and clearing an existing goal. Protected default account tests should
verify required `isSystem` metadata, the visible Default badge, editability,
deletion protection, and account-query synchronization. New transaction form
tests should cover default-account preselection for income and expense creation,
asynchronous options, preservation of explicit selections, and no default
selection for edits or transfers. Transaction mutation tests should verify
that account queries are invalidated.

Shared Select tests should cover both Base UI desktop keyboard behavior and the
responsive mobile drawer. On mobile, arrow-key navigation remains pending until
Enter or Space activates an option; Escape preserves the committed value and
restores focus to the trigger, while pointer selection remains immediate.

Profile form tests should use `mode: 'onBlur'` expectations and deferred
mutation responses for saving states. Assert that confirmed responses reset the
form, rejected responses preserve entered values and remain retryable, and
background profile refreshes do not overwrite dirty fields.

Prioritize behavior, accessibility, ownership of state, month boundaries, validation, and regressions. Avoid brittle implementation-detail assertions and meaningless coverage chasing.

## Existing Cross-Feature Coverage

When changing these areas, preserve or extend the relevant behavior:

- Month navigation defaults and invalid-value fallback.
- Navigation links preserve the selected month.
- Transaction forms use the selected month for default dates.
- Budget progress derives usage from backend planned and spent amounts; visual
  progress is clamped without changing backend financial values.
- Savings goal progress derives from cent-normalized account balances and goals;
  account cards clamp only the rendered indicator, while summaries retain the
  weighted aggregate percentage.
- Mutation hooks invalidate every known affected query family, including cross-feature dependencies.
- The contextual primary action registers and clears page actions.
- Auth flows expose accessible validation and error states.

## Commands

Use the package scripts that exist in `package.json`.

- `npm run test`
- `npm run test:watch`
- `npm run test:coverage`
- `npm run test:e2e`
- `npm run test:e2e:production`
- `npm run test:e2e:ui`
- `npm run storybook`
- `npm run build-storybook`

CI runs formatting, linting, typechecking, unit tests, the production build,
and the Storybook build in `.github/workflows/ci.yml` for pushes and pull
requests targeting `main`. Playwright runs separately in
`.github/workflows/e2e.yml`; it starts the local Vite server and uses
deterministic Auth and API route mocks, so the standard suite does not require
a live API, database, or Supabase project.

The normal Vitest and Playwright suites use mocks and do not require a running
PostgreSQL database or live Supabase credentials. The enabled Playwright suite
starts Vite at `http://localhost:5183`; the disabled-Signup suite starts it at
`http://localhost:5184`. These match their respective configured base URLs and
do not require local TLS certificates. Stop other servers using those ports
before running E2E tests. Local E2E runs use the deterministic Auth and API
route fixtures in `e2e/`.

## Testing Guidelines

- Prefer user behavior over implementation details.
- Use accessible queries when possible.
- Avoid brittle snapshots.
- Mock network calls consistently.
- For pending-request states, signal when the MSW handler is entered and hold its response on a deferred promise; release it in `finally` after asserting pending behavior. Do not use fixed network delays.
- For keyboard-operated popups, wait for the intended item to receive focus or become highlighted before sending an activation key; popup presence alone is not readiness.
- Keep tests focused and readable.
- Do not add a new testing framework without a clear reason.
