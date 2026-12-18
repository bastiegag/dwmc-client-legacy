> [!IMPORTANT]
> This repository is archived and no longer maintained.
> Active development continues in the [dwmc-client](https://github.com/bastiegag/dwmc-client)

# Dude, Where's My Cash? Web

The React/Vite frontend for Dude, Where's My Cash? (DWMC), a local-first
personal budgeting app for monthly cash flow, accounts, transactions, budgets,
and summaries. The companion [backend repository](https://github.com/bastiegag/dwmc-api)
owns persistence, authorization, financial rules, and the API contract.

## Features

- Review monthly cash flow, recent transactions, accounts, and budgets.
- Organize accounts, sections, and categories.
- Create, edit, filter, and delete income, expense, and transfer transactions.
- Plan monthly category budgets and review remaining amounts.
- Authenticate with Supabase Auth; store application data through the backend.

## Architecture

```text
Browser -> dwmc-web -> dwmc-api -> Prisma -> PostgreSQL
                   \-> Supabase Auth (browser session) -> bearer token -> dwmc-api
```

The frontend owns routing, forms, presentation, accessibility, and coordination
of API state. It does not connect to PostgreSQL, authorize users, or replace
backend financial calculations. The Supabase browser client handles Auth only;
all application-domain requests use the shared authenticated API client.

## Stack

React, TypeScript, Vite, React Router, TanStack Query, React Hook Form, Zod,
Base UI, Tailwind CSS, Supabase Auth, Vitest, Testing Library, MSW, Playwright,
and Storybook. See `package.json` for current versions.

## Local development

Use Node.js 24.x. To run the application against local data, first configure
and start the companion API, its isolated local PostgreSQL database, and a
Supabase Auth project. See the [development guide](docs/development.md) for
environment setup and safe test commands.

```bash
npm ci
cp .env.example .env.local
# Set the local API and browser-safe Supabase project values in .env.local.
npm run dev
```

The app is served at `http://localhost:5182`. `VITE_API_URL=/api/v1` uses the
Vite development proxy to reach `dwmc-api` at `http://localhost:3000`. All
`VITE_*` values are included in browser code; only public Supabase client
configuration belongs there. Never put database credentials, a service-role
key, or other backend secrets in this repository.

## Quality and useful commands

```bash
npm run validate
npm run test
npm run test:coverage
npm run test:e2e
npm run test:e2e:production
npm run test:e2e:signup-disabled
npm run profile:build
npm run storybook
npm run build-storybook
```

`npm run validate` runs formatting, lint, dependency-boundary checks,
typechecking, Vitest, the production build, and the Storybook build. Playwright
uses isolated Auth/API mocks; it does not require the local API, database, or
live Supabase services. Production-preview smoke tests run against a
previously-built `dist/` artifact. See [Testing](docs/testing.md) for safe
build values and suite details.

## Documentation

- [Architecture](docs/architecture.md) and [routing](docs/frontend-routing.md)
- [Development](docs/development.md), [API integration](docs/api.md), and
  [design system](docs/design-system.md)
- [Security](docs/security.md), [accessibility](docs/accessibility.md), and
  [performance](docs/performance.md)
- [Testing](docs/testing.md), [Storybook](docs/storybook.md), and
  [deployment](docs/deployment.md)
- [Release process](docs/RELEASING.md) and [roadmap](docs/roadmap.md)
- [Shared developer playbook](docs/dev-playbook.md) and
  [engineering audit playbook](docs/engineering-audit-playbook.md)

The package is private at `0.1.0`. There is no configured production
deployment or Storybook publishing workflow; `v1.0.0-beta.1` remains a planned
release target, not a published release. See [Deployment](docs/deployment.md)
for the external verification required before hosting.
