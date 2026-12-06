# Faith It architecture

Phase 1 uses a modular application built and deployed as one web service. The branch started at `6796b35` with the project documents. Browser code, HTTP handlers, data access and protected operating scripts have separate entry points. The production build emits a small static landing page and a Fastify server. A shared, versioned API and provider-neutral account identifiers keep the path open for native clients.

## Stack decisions

| Area | Selection and trade-offs |
| --- | --- |
| Web | Vite and TypeScript with semantic HTML, CSS logical properties and native browser APIs. Vite creates versioned, cacheable assets. This baseline needs no client framework and keeps the first-load JavaScript small. A component framework can be evaluated when application screens warrant it. A full-stack framework such as Next.js would add a rendering and deployment model that the current shell and API do not need. |
| API | Node.js 24 and Fastify 5 with strict TypeScript, schema validation with Zod, and JSON response schemas. One origin simplifies browser security and deployment. Separate feature modules and transport contracts support later mobile clients and service extraction. |
| Database | PostgreSQL 17 with `pg` and numbered SQL migrations. Foreign keys, transactions, owner-scoped policies and relational queries match the product better than a document store. Plain SQL keeps role grants, security-definer functions and policy details visible. Start with a small pool and use query plans and measured indexes before adding services. |
| Authentication | Supabase Auth is the initial managed choice for Phase 2. Historical data binds to internal user UUIDs and verified issuer/subject pairs. Compare provider support and recovery for passkeys before enabling them. Better Auth is a self-hosted alternative with heavier operational responsibility for credentials, mail and recovery. |
| Hosting | A Render free web service and managed Supabase PostgreSQL are candidates for an early test deployment. Idle spin-down, temporary files, quota ceilings and database project pauses make free plans appropriate for validation. A persistent, backed-up production tier is a release decision. A Worker-based host would require a different HTTP runtime. [Render free services](https://render.com/docs/free) · [Supabase plans](https://supabase.com/pricing) |
| Object storage | Private Supabase Storage is the initial candidate, with stable object identifiers and short-lived server-issued access as needed. Public media or S3-compatible storage can be evaluated separately once permitted assets and egress are known. The web host filesystem is for build assets. |
| Offline | A public-shell service worker, IndexedDB through `idb`, and browser Web Crypto. Private queue data has a per-account namespace and uses authenticated encryption. The API contract is transport-independent and can be backed by native app storage. |
| Internationalization | Typed messages and explicit HTML `lang` and `dir` attributes in English, French and Arabic. Use `Intl` for dates/numbers when feature work begins. Coptic is a content language independent of UI locale. Move to extraction and translation tooling when catalog size warrants it. |
| Notifications | Standards-based Web Push and a durable PostgreSQL schedule/outbox are the Phase 9 direction. Quiet hours and zones are evaluated server-side. Compare direct VAPID delivery with provider delivery at expected volume and use foreground fallback for unsupported browsers. |
| Testing and delivery | Node test runner, PostgreSQL integration tests, Playwright Chromium, axe, ESLint, `tsc`, npm lockfile/audit and Gitleaks. GitHub Actions performs the same build and test commands as development. |

## Application and API boundaries

- `src/web` contains the Vite entry and browser-only offline storage. Vite receives no server environment variables. `dist/public` is the only served build directory.
- `src/server` contains HTTP registration, runtime config, PostgreSQL and catalog services. `/api/v1/health` reports process liveness. `/api/v1/ready` returns `ready` or a generic `503 unavailable` based on schema and role checks. Both use `Cache-Control: no-store`.
- `src/shared` defines account identifiers and the v1 synchronization request/response contract. Private JSON endpoints will authenticate a session and resolve its internal account before opening an owner-scoped transaction. Clients cannot supply the account identity used for authorization.
- `db` holds migrations, role definitions and the development bootstrap. `scripts` contains commands for migration, catalog operations and building the service worker. Operator connection strings are held outside the web process.
- `content` stores source metadata. Rights are checked by distribution channel at read time. Actual Bible, prayer, multimedia and AI routes are gated until their phases implement authorization and the underlying rights and providers are confirmed.

Start with one application instance, stateless API handlers and PostgreSQL as the durable source of truth. Use CDN caching for immutable public assets, paginated device sync, and short-lived private media URLs. Scale slow background ingestion, delivery and retrieval independently when metrics justify it. [Database](DATABASE.md) · [Security](SECURITY.md) · [Offline sync](OFFLINE_SYNC.md)
