# Testing and quality checks

`npm run check` runs ESLint, strict TypeScript, Node tests and the production build. Node tests cover role-specific environment validation, non-cacheable API health/readiness, strict JSON/CSV and registry validation, sync contracts and encrypted IndexedDB queue behavior. Temporary test data contains no real user or spiritual content.

For database tests, start the local Compose database and run `npm run db:local-init` and `npm run db:migrate` before `npm run test:db`. The suite runs on PostgreSQL with separate owner, runtime and content logins. It exercises cross-account reads and writes, pooled context cleanup and denial of raw drafts and restricted tables. The content flow verifies immutable revisions, independent channel rights, state transitions and source revocation.

`npm run test:e2e` starts the built service and uses Playwright Chromium. Install Chromium via Playwright or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to an installed compatible executable. Browser checks cover locale routing, Arabic RTL at 320 pixels, keyboard focus, automated axe WCAG checks, installed manifest and offline shell behavior. Run `npm run build` and start the local database first.

The GitHub Actions workflow runs static checks, build, tests, `npm audit --audit-level=moderate` and Gitleaks. Only the release checks relevant to the Phase 1 surface have been defined. Authenticated flows and the complete OS/browser accessibility and offline matrices are required when their phases ship. [Current results](PROJECT_STATUS.md)
