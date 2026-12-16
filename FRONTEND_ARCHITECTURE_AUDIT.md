# Frontend Architecture Audit

**Repository:** `dwmc-web`  
**Branch:** `feat/visual-design-refinement`  
**Audit date:** 2026-12-08  
**Scope:** Initial read-only architecture review plus implementation follow-ups for F-02, F-03, and F-04. The follow-ups preserve existing application behavior while improving shared form associations, import structure, and dependency checks.

> **Historical audit:** This report preserves the findings and measurements for
> the 2026-12-08 revision; it is not the current performance or deployment
> assessment. Subsequent product work expanded Dashboard data fetching and
> resolved the PERF-01 production runtime failure. See the current
> [architecture](./docs/architecture.md), [performance](./docs/performance.md),
> [security](./docs/security.md), and [deployment](./docs/deployment.md)
> guides for the current implementation and release limitations.

## Executive summary

The frontend has a clear, practical feature-slice architecture. The backend remains authoritative for domain and financial rules, TanStack Query owns server state, and page routes are lazy-loaded. The nested Budgets and Transactions layouts have meaningful shared responsibilities and should remain.

No P1 findings were identified. Implementation follow-ups completed F-01 through F-04: the Dashboard defers transaction-option queries until needed and derives recent-transaction colors from summary metadata when available; `FormField` provides typed control associations; import grouping and type-only syntax are lint-enforced; feature entry points are narrower; twelve unused barrel files were removed after graph/reference checks; and the repository has an alias-aware dependency check. Bundle-size analysis remains a separate follow-up.

The obsolete archive, `AccountType`, starting-balance, and balance-adjustment references searched for in the frontend were absent. This audit does not recommend a rewrite or a generic CRUD/query abstraction.

## Scope, method, and inventory

The audit followed the evidence and cleanup rules in [the Engineering Audit Playbook](./docs/engineering-audit-playbook.md), the boundaries in [Frontend Architecture](./docs/architecture.md), the conventions in [Developer Playbook](./docs/dev-playbook.md), and the component guidance in [Design System](./docs/design-system.md). It included repository-wide path/reference inventories and focused implementation/consumer checks across routing, feature hooks, imports/exports, shared components, tests, and stories.

The initial inventory counts use tracked files from `git ls-files src`; dependency graph figures below compare the initial and final source-only scans. “Reviewed source files” means files included in the repository-wide inventory/search scope; it does **not** mean every file was read line by line. Component/hook/page counts are path-based module counts, not AST counts of React declarations.

| Inventory item                  |                                                   Count | Counting method and qualification                                                                                 |
| ------------------------------- | ------------------------------------------------------: | ----------------------------------------------------------------------------------------------------------------- |
| Tracked TypeScript source files |                                                     603 | `.ts` and `.tsx` files under `src`; included in repository-wide inventory/reference searches.                     |
| Component modules               |                                                     151 | `.ts`/`.tsx` under a `components/` directory, excluding tests and stories.                                        |
| Hook modules                    |                                                      49 | `.ts`/`.tsx` under a `hooks/` directory, excluding tests.                                                         |
| Page and layout modules         |                                                      18 | `.tsx` under `pages/` or `layouts/`, excluding tests and stories.                                                 |
| `index.ts` / `index.tsx` files  |                                 55 initially; 43 remain | Twelve unreferenced barrel files were confirmed and removed; all remaining index files have graph consumers.      |
| Circular dependencies           | 14 reported violations in 2 clusters initially; 0 final | Final repository-wide Dependency Cruiser check passes, including type-only dependencies.                          |
| Unused files/exports            |                          12 unused barrel files removed | No other production implementation was confirmed unused; symbol-level scans produced substantial false positives. |
| Import-organization issues      |             Automated repository-wide enforcement added | ESLint autofix now groups imports, sorts specifiers, merges duplicates, and enforces type-only imports.           |

## Findings

### F-01 — Defer Dashboard transaction-option queries until needed

**Priority:** P2
**Status:** Implemented.

**Finding and evidence:** The Dashboard called `useTransactionOptions()` unconditionally, starting account and section queries alongside the monthly summary. The account list is used only by transaction forms. Recent transactions use category section IDs for their badge colors, so section data also had a Dashboard display consumer.

**Summary completeness review:** The backend's [summary.repository.ts](https://github.com/bastiegag/dwmc-api/blob/main/src/modules/summary/summary.repository.ts) reads all transactions and recent transactions with the same month predicate. [summary.service.ts](https://github.com/bastiegag/dwmc-api/blob/main/src/modules/summary/summary.service.ts) builds the expense and income category breakdowns from every categorized monthly transaction, without truncating them, and includes each category's section color. Recent transaction category objects include a section ID but not its color. Thus, for a consistent summary response, the category breakdowns provide colors for all recent income/expense categories. The Dashboard also checks for any recent category whose section color is absent and enables the sections query as a fallback; this covers incomplete summary data or a write between the backend's separate summary queries.

**Implementation:** `useAccounts` and `useSections` accept optional `enabled` settings that do not alter query keys or API parameters. `useTransactionOptions` supports independent account and section enablement. On a normal Dashboard visit, only the monthly summary request runs; its category metadata supplies recent-transaction colors. Sections are enabled only when the summary misses a required color, and both accounts and sections are enabled while the transaction dialog is open. The Dashboard no longer renders transaction-form loading/errors while the dialog is closed. Select controls stay disabled until their option data exists, while successful empty lists remain distinguishable from loading or failed queries. Closing the dialog disables the queries without clearing their cache. The Transactions layout keeps both option queries enabled by default and continues to use the same query keys and invalidation behavior.

**Request behavior:** Before the change, a cold Dashboard visit started the monthly summary, account, and section requests. After the change, a normal visit starts only the monthly summary request; a missing recent-category color conditionally starts the sections request. Opening a transaction dialog enables both option requests (subject to existing cache data). React Query caching can suppress network requests in either case.

**Historical scope note:** The “summary-only” request behavior above describes the Dashboard immediately after F-01. Later Dashboard trend/calendar work added current-month and prior-month Overview aggregate requests. The current request graph is documented in [Frontend Architecture](./docs/architecture.md) and measured separately in [Frontend Performance](./docs/performance.md); do not use this historical request count as the current baseline.

**Remaining dependency:** The current API response can omit section color from an individual recent-category object, so the Dashboard retains a conditional sections-query fallback for a recent category absent from summary category metadata. A future backend enhancement could include the section's ID and color on each recent transaction category, eliminating this fallback without changing frontend behavior.

**Benefit:** Avoids the account request and usually the sections request during Dashboard-only visits while preserving recent-transaction colors and form recovery states.
**Complexity / regression risk:** Low–medium; independent query enablement, incomplete summary data, and dialog lifecycle are covered by focused tests.
**Coverage:** Verifies no initial option requests when summary metadata is sufficient, conditional section fallback and retry, deferred account loading, dialog loading/errors, and disabled controls while option data is unavailable.

### F-02 — Make `FormField` control associations reliable

**Priority:** P2
**Status:** Implemented.

**Finding at audit time:** [FormField.tsx](./src/components/form/FormField.tsx#L26) rendered labels, descriptions, and error IDs, but did not ensure that its child control received the corresponding associations. [CurrencyInput.tsx](./src/components/form/CurrencyInput.tsx#L190) and other composed fields owned similar control-level wiring.

**Resolution:** `FormField` now uses a typed render prop to provide the control ID, label association, deduplicated `aria-describedby`, invalid, required, and disabled state. Native controls receive those props directly; custom controls map them to their focusable trigger/input, while grouped controls retain `Fieldset`/`FieldLegend` semantics. Built-in field wrappers and direct compositions were migrated, including responsive selection drawers. Caller-provided names and invalid states are preserved, and dynamic error removal clears stale references.

**Coverage:** Behavioral tests cover labels, descriptions, errors, deduplicated external IDs, dynamic error removal, required/disabled state, custom controls, multiple fields, and representative native and custom field components. Storybook documents native and custom render-prop compositions and field states. Design-system and developer documentation describe when to use `FormField` versus lower-level field primitives.

**Benefit:** Reduces the chance of inaccessible custom forms and avoids repeating association logic across controls.  
**Complexity / regression risk:** Medium; changing a shared field API can affect many forms.

### F-03 — Standardize import groups and feature boundaries

**Priority:** P3  
**Status:** Implemented.

[eslint.config.js](./eslint.config.js) configures `simple-import-sort` for React/React-related packages, other external packages, `@/app`, shared components, features, shared domain/utilities, and relative imports. It also enforces inline type specifiers when mixed with runtime imports, standalone type-only imports otherwise, duplicate-import merging, and unused-import errors. The existing lint-staged command runs ESLint autofix and Prettier for changed TypeScript files.

Feature roots now expose focused APIs. Cross-feature consumers use scoped entry points for genuine dependencies such as budget query keys, while feature-local code can use local modules. Twelve unreferenced barrel files were removed; category/account component barrels and transaction/budget entry points were narrowed to observed consumers. The router retains direct lazy page/route imports to preserve route-level code splitting.

[.dependency-cruiser.cjs](./.dependency-cruiser.cjs) blocks cross-feature private imports, application imports of private feature modules (except the route loader), and shared runtime imports into features. The repository-wide check includes application code, tests, stories, and E2E TypeScript.

### F-04 — Enforce a reproducible TypeScript dependency check

**Priority:** P3 (tooling)  
**Status:** Implemented.

`dependency-cruiser` is configured with `tsconfig.app.json` alias resolution and `tsPreCompilationDeps: 'specify'`, so type-only dependencies participate in cycle checks. The new `npm run check:dependencies` command is included in `npm run validate`. It analyzes the repository, including dynamic route imports, E2E tests, and Storybook, and enforces cycle and dependency-boundary rules.

The source-only baseline was 604 modules and 2,204 dependency edges; it had 14 cycle violations across two clusters, 18 dynamic edges, 1,068 alias edges, and no unresolved internal aliases. The final source-only graph has 592 modules and 2,086 edges, 18 dynamic edges, 1,061 alias edges, no unresolved aliases, and no cycle edges or dependency violations. The twelve-module reduction corresponds to the confirmed unused barrel files removed; the edge count also fell after narrowing exports and imports.

An attempted unused-export scan was not adopted: it reported 872 candidates, including known false positives for barrel re-exports and lazy named route exports. That output was treated as a candidate list, not proof; removals were based on graph and repository-reference evidence.

## Keep: abstractions and boundaries supported by evidence

- **`TransactionItem` is a domain adapter, not a redundant forwarder.** It maps a `Transaction` to row labels, handles missing account/category relations, and adapts `onEdit(transaction)` to the row callback ([TransactionItem.tsx](./src/features/transactions/components/TransactionItem.tsx#L17)). Production usage is in [TransactionList.tsx](./src/features/transactions/components/TransactionList.tsx#L61). The Dashboard uses [TransactionRow](./src/features/transactions/components/TransactionRow.tsx) directly with a different summary-transaction shape in [RecentTransactionsCard.tsx](./src/features/dashboard/components/RecentTransactionsCard.tsx#L21). Keep both; consolidating them would either duplicate adapters or add unnecessary configurability.
- **Lazy routes and nested layouts are justified.** Route-level lazy imports remain in [router.tsx](./src/app/router/router.tsx#L18). The shared [TransactionsLayout.tsx](./src/features/transactions/layouts/TransactionsLayout.tsx#L43) owns state shared by Overview and History, while Budgets similarly shares month-scoped data and navigation. Do not split these layouts solely to reduce line counts.
- **Cross-feature invalidation is explicit for real data dependencies.** Transaction changes affect accounts, budgets, and Dashboard data; category deletion affects related views. Keep explicit invalidation and its tests for now rather than introducing a generic CRUD or global cache coordinator. The current concern is dependency visibility, not evidence of incorrect invalidation.
- **Shared field primitives and finance icon presentation have genuine cross-feature use.** `Field`/`FormField` are used by shared controls; `FinanceIcon` is used by Dashboard, Budgets, transactions, and selection fields. Keep these shared instead of moving them into a single feature.
- **Accessibility foundations are present.** Visible focus styling exists in [globals.css](./src/styles/globals.css#L10); reduced-motion handling exists in [utilities.css](./src/styles/utilities.css#L48); [SkipLink.tsx](./src/components/layout/SkipLink.tsx#L6) is used by both application layouts. The `FormField` association concern above is a targeted gap, not a reason to redesign the field system.

## Dead and obsolete code

A repository-wide search of the current frontend source/configuration/docs/tests found no remaining references to the retired archive/soft-delete model, `isArchived`, `includeArchived`, `AccountType`, `startingBalance`, balance adjustments, or the named obsolete period/budget-navigation concepts. Twelve unreferenced barrel files were confirmed using the dependency graph and repository-wide searches, then removed. Confirmed unused re-exports were removed or narrowed in feature entry points; no additional production component or hook implementation was removed.

`TransactionItem`'s “Deleted account” fallback is intentional: transaction history can outlive an account relation. It is not obsolete archive code and should remain.

## Performance and validation

### Bundle profiling follow-up

The measurements in this section belong to the separate 2026-12-08
architecture/import-refactor comparison. They are retained as historical
evidence and are not directly comparable to the later post-PERF-01 baseline in
[performance.md](./docs/performance.md).

`npm run profile:build` now reports asset counts and raw/per-asset gzip/Brotli sizes, the largest and over-threshold JavaScript assets, manifest-derived initial and route static closures, shared vendor chunks, Rolldown module contributions, and repeated modules. Compressed values are estimates—not network measurements—and route closures exclude nested dynamic imports.

The previously reported **14.2%** increase was not a comparable code-size regression. Its baseline archive omitted the local `.env` build inputs: with Supabase configuration unset, tree shaking removed the Supabase SDK, producing 60 JavaScript assets / 1,523.9 KiB. Rebuilding that baseline and the import-refactor revision with the same environment and installed dependencies includes Supabase in both:

| Revision / build state              | JS assets |      Raw JS | Gzip estimate | Brotli estimate | Initial JS closure (raw / gzip / Brotli) |
| ----------------------------------- | --------: | ----------: | ------------: | --------------: | ---------------------------------------: |
| Before import refactor (`a94b130^`) |        63 | 1,737.5 KiB |     530.4 KiB |       469.0 KiB |              1,100.0 / 336.4 / 296.8 KiB |
| After import refactor (`a94b130`)   |        74 | 1,740.5 KiB |     534.9 KiB |       472.9 KiB |              1,100.2 / 336.6 / 297.0 KiB |

With equivalent build inputs, the import-refactor comparison is **+3.0 KiB raw (0.17%)**, not +216.63 KiB; its 11 additional chunks reflect distribution, not repeated modules. The module report finds no module emitted into multiple chunks.
The `dependencies` block in `package.json` was unchanged by `a94b130`; its new packages are development tooling.

The measured optimization replaces broad Transactions-barrel imports in the application shell and account/category invalidation hooks with focused public entries. Against the pre-optimization branch (`59113ba`), the initial JS closure falls by **171.1 KiB raw** (1,273.9 → 1,102.8 KiB), **52.4 KiB gzip estimate**, and **46.7 KiB Brotli estimate**. The initial bundle had been carrying feature code before its route was visited; the final route entries remain lazy, and the total emitted JS changes by only **+1.9 KiB raw**.

| Route                 | Before: additional raw JS | Final: additional JS (raw / gzip / Brotli) | Final loaded raw JS |
| --------------------- | ------------------------: | -----------------------------------------: | ------------------: |
| Login                 |                   6.4 KiB |                    157.2 / 46.9 / 41.9 KiB |         1,260.0 KiB |
| Dashboard             |                  10.6 KiB |                    183.2 / 57.9 / 51.7 KiB |         1,286.0 KiB |
| Transactions Overview |                  11.3 KiB |                    180.6 / 57.1 / 51.0 KiB |         1,283.4 KiB |
| Transactions History  |                  14.0 KiB |                    186.6 / 59.7 / 53.3 KiB |         1,289.4 KiB |
| Budgets Plan          |                 391.9 KiB |                  546.0 / 163.9 / 145.7 KiB |         1,648.7 KiB |
| Budgets Remaining     |                  18.4 KiB |                     46.2 / 14.5 / 12.9 KiB |         1,149.0 KiB |
| Accounts              |                  14.2 KiB |                    168.3 / 51.5 / 46.1 KiB |         1,271.1 KiB |
| Categories            |                  16.6 KiB |                    171.3 / 52.1 / 46.5 KiB |         1,274.1 KiB |
| Settings              |                   1.6 KiB |                       27.9 / 8.0 / 7.1 KiB |         1,130.7 KiB |
| Profile               |                   5.8 KiB |                    156.5 / 46.9 / 42.0 KiB |         1,259.3 KiB |

“Additional JS” is the route's unique static closure excluding the initial closure; “loaded JS” is their union, with shared files counted once. All ten measured route entries are lazy in the final Vite manifest. The Budgets Plan remains the largest route payload; Recharts is still route-lazy. Final production output is **79 JS assets / 1,744.8 KiB raw / 536.6 KiB gzip estimate / 474.3 KiB Brotli estimate**, plus **1 CSS asset / 86.2 KiB raw**. The largest JS asset is **198.0 KiB**; none exceed Vite's 500 kB threshold. No duplicate module IDs were emitted.

The largest Rolldown rendered module contributions are Base UI (598.6 KiB), React DOM (523.9 KiB), and Recharts (513.7 KiB); these are pre-minification estimates, not final asset sizes. Thirty vendor chunks are referenced by multiple route closures (1,132.3 KiB raw total, unique files). Storybook is a separate build: it emits 311 JS assets and 1 CSS asset. Its two >500 kB warnings are the `runtime` (792.7 KiB) and `axe` (645.0 KiB) assets, not production application chunks. Addons and the warning threshold remain unchanged.

The Vite 8.4.1/Rolldown vendor-group configuration was retained. Removing the vendor group reduced file count but produced a 1,242.7 KiB initial entry and a warning; disabling `entriesAware` worsened the initial closure to 1,374.1 KiB raw. Neither alternative improved actual route loading.

### Validation

- `npm run profile:build`, standalone production build, and Storybook build passed. Storybook reports the two oversized assets listed above.
- Formatting, ESLint, dependency analysis (**684 modules, 2,197 dependencies**), and TypeScript checks passed. Two `npm run validate` attempts each reached Vitest and had one failure among 1,490 tests: a `DropdownMenu` keyboard test failed once but passed in isolation; `SettingsPage`'s keyboard theme-selection test failed in the second run and in isolation (expected “Dark”, received “Light”). Neither test or feature was changed for this bundle task.
- Full Playwright suite: **86/86 passed**. Application accessibility tests: **4/4 passed**.
- `git diff --check` passed.

### Keyboard and asynchronous test reliability

The Settings keyboard test assumed that a mouse-opened Select was ready for a fixed sequence of three ArrowDown events. In the actual keyboard flow, the first ArrowDown opens the Select and initially highlights the selected System option; focus reaches that option asynchronously. The test now opens and navigates with the keyboard, waits for each expected option to be both highlighted and focused, then verifies Dark is displayed, applied to the document, persisted, and focus returns to the trigger. No Select component defect was found.

The intermittent DropdownMenu test treated menu presence and its highlighted marker as proof that Enter would reach the intended action. The focused run still missed the action after waiting only for the marker; waiting for the Rename item to receive focus made activation deterministic. Existing Escape/focus-restoration and disabled-action coverage remains. The related SelectField keyboard test now uses keyboard opening and waits for the intended option's focus and highlight as well.

The ProfileForm pending-state tests used fixed 50 ms and 100 ms response delays. They now signal entry into the MSW handler and hold the response on a deferred promise until pending, disabled-control, and duplicate-submission assertions complete. Each gate is released in `finally`, including the existing refetch/save race test. Environment stubs in the ProfileForm and ProfilePage tests are restored after each test; the Settings and SelectField media-query mocks and the ProfileForm fetch spy also clean up on failure.

No application component changes were required. The five focused files passed **three independent executions** (**28/28 tests per execution**). `npm run validate` passed **three consecutive runs**, each covering **283 test files / 1,490 tests**, formatting, lint, dependency analysis, typechecking, production build, and Storybook build. The full Playwright suite passed **86/86**, and the application accessibility spec passed **4/4**. Existing Storybook chunk-size warnings remain unchanged; no intermittent failures appeared in the required repetitions.

### AccountDialog Storybook CI failure

The CI run for commit `64590dc` (`48348467260`) failed three AccountDialog
interaction stories: Delete Confirmation, Delete Error, and Pending Delete.
`AccountDialog` correctly keeps deletion disabled until the latest persisted
account balance is verified; the failure was caused by an unhandled balance
request, not by that safeguard.

The story mocked `*/api/v1/accounts/:id`, while the Storybook test project
deterministically configures `VITE_API_URL` as `http://localhost:8787`. In CI,
the request was therefore `GET http://localhost:8787/accounts/account-zero-balance`
and did not match the handler. The handler now uses the configured Storybook
origin and `/accounts/:id` path. A repository-wide review found no other
Storybook MSW handler assuming the `/api/v1` prefix; Supabase story handlers
continue to use their separate `*/auth/v1/...` convention.

Validation of the fix passed the affected AccountDialog stories (**11/11**)
with `VITE_API_URL=http://localhost:8787`, with no unhandled MSW requests.
The first standalone `npm run test` attempt encountered the pre-existing
intermittent ThemePreferenceControl keyboard failure, but the required
`npm run validate` completed successfully: formatting, lint, dependency
analysis (**684 modules, 2,197 dependencies**), typechecking, **283 test files /
1,490 tests**, production build, and Storybook build all passed. Storybook
retained its existing oversized `runtime` and `axe` chunk warnings.
`git diff --check` also passed. No production API URL, account-deletion rule,
timeout, assertion, or backend connectivity requirement was changed.

## Incremental refactoring roadmap

1. **Dead code and obsolete infrastructure:** The twelve unused barrels and confirmed unused re-exports were removed. Do not infer more dead code from the unreliable symbol-scan candidates; require consumer evidence.
2. **Imports and public APIs:** F-03 and F-04 are implemented. Keep ESLint autofix and `npm run check:dependencies` in the quality gate, preserve route-level lazy imports, and maintain focused public entry points.
3. **Wrappers and component layers:** No removal is recommended for `TransactionItem`; retain the domain adapter and `TransactionRow`. Do not consolidate components merely to reduce small amounts of JSX.
4. **Design-system consistency and accessibility:** F-02 is implemented. Keep using the `FormField` render prop for simple fields and preserve lower-level group semantics; do not redesign the design system.
5. **State, queries, and cache:** F-01 is implemented: derive Dashboard category colors from summary metadata, with a sections-query fallback only when a recent category lacks a color; enable account/section options for transaction dialogs. Keep explicit, tested cross-feature invalidation until a measurable duplication problem justifies a narrower shared contract.
6. **Pages, layouts, and performance:** Keep the existing Transactions/Budgets layouts and lazy routes. Revisit only if profiling or additional feature growth demonstrates a concrete problem; the current bundle profile shows no over-threshold asset.

## Audit disposition

The bundle-profiling follow-up is complete. The prior F-01–F-04 findings and
disposition remain. The AccountDialog Storybook CI fix is complete; the
unrelated keyboard-test flake remains documented as a separate concern.
