# Storybook

Storybook is the local visual and interaction reference for reusable UI and
representative feature components. It is not a separate design-system package
or a production deployment.

## Commands and build

```bash
npm run storybook
npm run build-storybook
```

The development server uses port `6006`. The static build writes to
`storybook-static/`. The repository has no Storybook publishing or hosting
workflow; do not assume stories are publicly deployed.

Storybook is included in `npm run validate` and the CI quality workflow.
Storybook interaction stories are also discovered by the Vitest Storybook
browser project in `vitest.config.ts`.

## Organization

Stories are discovered from `src/**/*.stories.*`. The sidebar groups work under
`Design System`:

- **Foundations** — live tokens, typography, spacing, surfaces, and icons.
- **Primitives** — low-level controls and building blocks grouped by actions,
  forms, layout, navigation, overlays, feedback, data display, and disclosure.
- **Form Fields** — composed fields with labels, descriptions, validation, and
  accessibility relationships.
- **Patterns** — repeated multi-component behavior such as form validation,
  loading, errors, and empty states.
- **Product** — deterministic examples from accounts, authentication, budgets,
  categories, dashboard, profile, settings, and transactions.

Colocate component stories as `ComponentName.stories.tsx`. Keep
foundation-only stories under `src/stories/foundations/`. Use explicit,
human-readable CSF titles, typed args, `tags: ['autodocs']` for public
component documentation, and controls for useful public props. Document
composition guidance rather than generating a story for every possible prop
combination.

## Providers, data, themes, and viewports

`.storybook/main.ts` configures the React/Vite framework, a11y, themes, docs,
Vitest, and Chromatic addons, plus the `@` alias. `.storybook/preview.ts`
loads global styles, the MSW loader, light/dark theme decorator, story order,
and viewport presets:

| Preset       |   Viewport |
| ------------ | ---------: |
| Small mobile |  320 × 640 |
| Large mobile |  430 × 932 |
| Tablet       | 768 × 1024 |
| Desktop      | 1280 × 800 |

Storybook defaults to light theme and offers light/dark toolbar selection; it
does not emulate the operating system's `system` theme option.
`.storybook/with-app-providers.ts` supplies a MemoryRouter, QueryClient with
retries disabled, ThemeProvider, and toaster where a story needs app context.

| Change                                              | File                               |
| --------------------------------------------------- | ---------------------------------- |
| Story discovery, addons, framework, alias           | `.storybook/main.ts`               |
| Global styles, theme decorator, ordering, viewports | `.storybook/preview.ts`            |
| App providers for stories                           | `.storybook/with-app-providers.ts` |
| A component or product story                        | Colocated `*.stories.tsx` file     |

Stories must use synthetic deterministic data. API-facing stories should use
story-level MSW handlers at the configured test API origin
`http://localhost:8787`; do not call a live API or Supabase project and do not
reuse a production `.env.local` configuration. Auth-related stories use the
test Supabase URL and dummy public key defined by Storybook config. Storybook
Signup is enabled only to exercise both authentication-link states; it does
not enable a real registration service.

## Adding a shared component story

1. Check for an existing primitive, composed field, or pattern before adding
   another component.
2. Put the story beside the component and choose the matching sidebar
   category.
3. Show the default state plus meaningful loading, empty, error, validation,
   disabled, focus, and theme variants supported by the component.
4. Provide accessible labels and deterministic fixtures. Add MSW only when
   the story genuinely exercises a request.
5. Include `play` interactions only when they clarify public behavior; keep
   unit/accessibility tests authoritative for regression coverage.
6. Run `npm run test` and `npm run build-storybook`.

See [Design System](design-system.md) for component ownership, tokens, and
composition rules, and [Testing](testing.md) for Storybook browser testing.

## Coverage candidates for the next Storybook review

The current checkout contains 137 tracked `*.stories.tsx` files. A basic
colocation inventory found no adjacent stories for `FormDrawer`, `FinanceIcon`,
`FormDeleteButton`, `SelectionFieldRow`, and `FormError`. These are review
candidates, not automatic omissions: some are internal composition helpers
that may be adequately demonstrated by higher-level stories. The next
Storybook review should decide whether each has independent public behavior
worth documenting and check product/story coverage beyond this file inventory.

The historical architecture audit recorded oversized Storybook `runtime` and
`axe` build assets. Those were Storybook-only assets, not production app
chunks; confirm their current size during the next Storybook review rather than
treating old measurements as current.
