# Faith It architecture

Phase 1 uses a modular application built and deployed as one web service. The branch started at `6796b35` with the project documents. Browser code, HTTP handlers, data access and protected operating scripts have separate entry points. The production build emits a small static landing page and a Fastify server. A shared, versioned API and provider-neutral account identifiers keep the path open for native clients.

## Stack decisions

| Area | Selection and trade-offs |
| --- | --- |
| Web | Vite and TypeScript with semantic HTML, CSS logical properties and native browser APIs. Vite creates versioned, cacheable assets. This baseline needs no client framework and keeps the first-load JavaScript small. A component framework can be evaluated when application screens warrant it. A full-stack framework such as Next.js would add a rendering and deployment model that the current shell and API do not need. |
| API | Node.js 24 and Fastify 5 with strict TypeScript, schema validation with Zod, and JSON response schemas. One origin simplifies browser security and deployment. Separate feature modules and transport contracts support later mobile clients and service extraction. |
| Database | PostgreSQL 17 with `pg` and numbered SQL migrations. Foreign keys, transactions, owner-scoped policies and relational queries match the product better than a document store. Plain SQL keeps role grants, security-definer functions and policy details visible. Start with a small pool and use query plans and measured indexes before adding services. |
| Authentication | Supabase Auth issues and verifies identity sessions. Fastify acts as the browser's backend, using local GoTrue for development and the managed service for deployment. It maps verified issuer/subject pairs to internal UUIDs. Experimental provider passkeys are enabled explicitly. |
| Hosting | A Render free web service and managed Supabase PostgreSQL are candidates for an early test deployment. Idle spin-down, temporary files, quota ceilings and database project pauses make free plans appropriate for validation. A persistent, backed-up production tier is a release decision. A Worker-based host would require a different HTTP runtime. [Render free services](https://render.com/docs/free) · [Supabase plans](https://supabase.com/pricing) |
| Object storage | Private Supabase Storage is the initial candidate, with stable object identifiers and short-lived server-issued access as needed. Public media or S3-compatible storage can be evaluated separately once permitted assets and egress are known. The web host filesystem is for build assets. |
| Offline | A public-shell service worker, IndexedDB through `idb`, and browser Web Crypto. Private queue data has a per-account namespace and uses authenticated encryption. The API contract is transport-independent and can be backed by native app storage. |
| Internationalization | Typed messages and explicit HTML `lang` and `dir` attributes in English, French and Arabic. Use `Intl` for dates/numbers when feature work begins. Coptic is a content language independent of UI locale. Move to extraction and translation tooling when catalog size warrants it. |
| Notifications | Standards-based Web Push and a durable PostgreSQL schedule/outbox are the Phase 9 direction. Quiet hours and zones are evaluated server-side. Compare direct VAPID delivery with provider delivery at expected volume and use foreground fallback for unsupported browsers. |
| Testing and delivery | Node test runner, PostgreSQL integration tests, Playwright Chromium, axe, ESLint, `tsc`, npm lockfile/audit and Gitleaks. GitHub Actions performs the same build and test commands as development. |

## Application and API boundaries

- `src/web` contains the Vite entry and browser-only offline storage. Vite receives no server environment variables. `dist/public` is the only served build directory.
- `src/server` contains HTTP registration, runtime config, PostgreSQL and catalog services. `/api/v1/health` reports process liveness. `/api/v1/ready` returns `ready` or a generic `503 unavailable` based on schema and role checks. Both use `Cache-Control: no-store`.
- `src/shared` defines account identifiers, profile validation and the v1 synchronization contract. Private endpoints resolve the internal account from a server session before opening an owner-scoped transaction. Protected `/app` routes share the compiled HTML shell and load personal data through non-cacheable account APIs.
- `db` holds migrations, role definitions and the development bootstrap. `scripts` contains commands for migration, catalog operations and building the service worker. Operator connection strings are held outside the web process.
- `content` stores source metadata. Rights are checked by distribution channel at read time. Feature routes with pending implementations disclose availability. The content reader exposes only current display-authorized catalog records.

Start with one application instance, stateless API handlers and PostgreSQL as the durable source of truth. Use CDN caching for immutable public assets, paginated device sync, and short-lived private media URLs. Scale slow background ingestion, delivery and retrieval independently when metrics justify it. [Database](DATABASE.md) · [Security](SECURITY.md) · [Offline sync](OFFLINE_SYNC.md)

## Account boundary

Email links and OAuth use PKCE with a sealed, short-lived browser flow cookie. WebAuthn runs its device ceremony in the browser and hands the assertion to Supabase for verification through the server. Email, OAuth and passkey results converge on the same opaque device session. Supabase access and refresh credentials stay in encrypted database rows. Password recovery and first-factor states have restricted scopes.

Protected routes under `/app` use the Midnight & Gold components and shared locale preferences. The browser receives an HttpOnly session cookie and a separate device identifier for offline verification. Signed offline permits let a previously authenticated browser open the generic shell and use on-device appearance controls for at most one day. Personalized account data and identity operations require an online session.

Profile photos are decoded, bounded and re-encoded as small WebP files in PostgreSQL. This delivers owner-only photos without object storage credentials. Move larger media to private object storage when its upload, egress and retention requirements are known. [Provider activation](DEPLOYMENT.md) · [Offline sync](OFFLINE_SYNC.md)

## Authenticated application shell

Fastify serves a finite set of authenticated routes under `/app`. The browser keeps the header and adaptive navigation mounted during same-origin transitions, aborts superseded reads, updates titles and focus, and handles Back and Forward through browser history. The validated local return path survives email or OAuth redirects and skippable onboarding. Direct route access and each API read check the session independently.

`GET /api/v1/shell` provides layout, the account’s daily goals and streak, the unread indicator, and published material for the requested locale and device-local civil day. The browser formats Gregorian and Coptic dates using Intl and preserves the local day when converting. This date display has no movable feast or fasting rules. The preference patch updates only one section at a time. Layout reads and writes run inside the same owner-scoped database boundary as account settings.

Global search matches localized feature labels in the browser and authorized catalog titles on the server. A protected reader rechecks publication rights at open time. The notification center displays delivered, due records from an allowlist of localized, generic templates. Push subscriptions, scheduling and delivery workers remain future work. [Database](DATABASE.md) · [Content sources](CONTENT_SOURCES.md)
