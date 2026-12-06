# Faith It

Faith It is a Coptic Orthodox spiritual companion for the web. The web app provides a localized Midnight & Gold interface, verified accounts and an authenticated dashboard. PostgreSQL stores personal layout preferences, and the protected content workflow governs what the dashboard and search can display.

## Start locally

Use Node.js 24, npm 11, Docker and Docker Compose. The version used for verification is in `.node-version`.

```sh
npm ci
cp .env.example .env
npm run auth:local-init
docker compose --env-file .env --env-file .env.auth -f compose.yaml -f compose.auth.yaml up -d --wait
npm run db:local-init
npm run db:migrate
npm run build
npm start
```

Open `http://localhost:3000`. GoTrue supplies local authentication. Open `http://127.0.0.1:54324` to view verification, passwordless and recovery emails in Mailpit. Open email links in the same browser session and use `localhost` for WebAuthn. After signing in, choose **Customize layout** on Home to edit shortcuts and widgets. Development database and identity ports bind to loopback. The generated `.env.auth` is ignored by Git. [Provider activation](DEPLOYMENT.md)

For hot reload, run `npm run dev:api` and `npm run dev:web` in separate terminals with the default API port. The frontend prints its local URL and proxies `/api` to port 3000. Use the production build to exercise the service worker.

## Validate

```sh
npm run check
npm run test:db
npx playwright install chromium
npm run test:e2e
npm audit --audit-level=moderate
```

- [Project specification](PROJECT_SPEC.md), [roadmap](ROADMAP.md) and [status](PROJECT_STATUS.md)
- [Architecture](ARCHITECTURE.md), [database](DATABASE.md) and [offline sync](OFFLINE_SYNC.md)
- [Sources and content review](CONTENT_SOURCES.md), [security](SECURITY.md) and [privacy](PRIVACY.md)
- [Design system](DESIGN_SYSTEM.md), [testing](TESTING.md), [deployment](DEPLOYMENT.md), [maintenance](MAINTENANCE.md) and [production checklist](PRODUCTION_CHECKLIST.md)
