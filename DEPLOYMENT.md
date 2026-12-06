# Deployment preparation

Phase 1 can build on a clean checkout with Node.js 24. Evaluate an early Render web service and managed PostgreSQL project before using the existing Faith It domain. The proposed Render service uses `npm ci && npm run build` and starts with `npm start`. Bind `HOST=0.0.0.0`, use the platform's `PORT`, set `NODE_ENV=production`, and point the health check to `/api/v1/ready`. Idle behavior, database capacity, private object storage allowances and database backup availability need to be confirmed for the chosen plans. [Render web services](https://render.com/docs/web-services) · [Render free limits](https://render.com/docs/free) · [Supabase pricing](https://supabase.com/pricing)

Provision the role groups with `db/roles.sql` from a private environment and grant each individual login only its required capability. Use a managed database CA bundle if the endpoint requires it, keep `DATABASE_TLS=verify-full`, and use a direct or session-mode endpoint for migrations. Set only the runtime URL in the web service. Use separately scoped credentials from protected release and content jobs. The service never runs migrations on startup.

Apply and verify migrations against a disposable staging database, then back up the target and apply compatible changes before updating the web service. Smoke-test liveness, readiness, language routing and cache headers. For a rollback, redeploy the previous build only if it is compatible with the current schema. Use a forward database fix or a tested recovery procedure for a database incident. Verify TLS and domain control before attaching the existing domain.

A live deployment needs the approved host and database, role credentials, verified TLS and domain access. [Project status](PROJECT_STATUS.md)

## Activate hosted authentication

Set `APP_ORIGIN` to the exact HTTPS web origin and `AUTH_URL` to the project's HTTPS `/auth/v1` endpoint. Set `AUTH_PUBLIC_KEY` to the Supabase publishable or legacy anon key. Provision a random 32-byte base64url `AUTH_SESSION_KEY`, a P-256 PKCS#8 DER key encoded as base64url in `AUTH_OFFLINE_PRIVATE_KEY`, and a secret Supabase credential in `AUTH_ADMIN_KEY` to enable provider account deletion. Store all private values in the host's secret manager. Use the same values across web instances. The app accepts local HTTP only on loopback outside production.

Set the Supabase Site URL to `APP_ORIGIN` and allow the exact `APP_ORIGIN/auth/callback` redirect. Require email confirmation, set the provider password minimum to 12 characters, enable TOTP enrollment and verification, and configure tested transactional SMTP. The default PKCE links need the browser that requested them. Enable separate OAuth integrations in Supabase before listing their names in `AUTH_OAUTH_PROVIDERS`.

| Method | Hosted activation |
| --- | --- |
| Google (`google`) | Register a Web OAuth client and authorized project callback. Add the OAuth ID and secret to Supabase and configure Google's consent screen and eligible users. [Supabase setup](https://supabase.com/docs/guides/auth/social-login/auth-google) |
| Apple (`apple`) | Enroll in the Apple Developer Program, register the Services ID and return URL, and upload the Apple credentials through the provider configuration. Schedule rotation of the Apple OAuth client secret. [Supabase setup](https://supabase.com/docs/guides/auth/social-login/auth-apple) |
| Microsoft (`azure`) | Register a Microsoft Entra application, choose account types and tenant restrictions, register the Supabase callback, and configure the client ID and secret. Faith It requests the required email scope. [Supabase setup](https://supabase.com/docs/guides/auth/social-login/auth-azure) |
| Passkeys | Enable passkeys in Supabase, configure the final domain as the WebAuthn RP ID and add the exact HTTPS origin. Set `AUTH_PASSKEYS=true` after the provider configuration is confirmed. Changing the RP ID breaks existing passkeys. The provider API currently requires explicit experimental opt-in. [Supabase passkeys](https://supabase.com/docs/guides/auth/passkeys) |

Use the Supabase project's `/auth/v1/callback` provider redirect when registering Google, Apple or Microsoft with their provider. The provider then hands the browser back to the separate Faith It `/auth/callback` route. Validate verification mail, passwordless mail, recovery, TOTP, account deletion, and each enabled external sign-in flow against the actual HTTPS origin before enabling production registrations.

## Application shell smoke test

Apply migration `008_application_shell.sql` before starting the shell build. Verify that a direct link to `/app/notifications` redirects an anonymous visitor to sign-in and resumes after authentication. Confirm that an account can save a layout, switch language and search a reviewed display-authorized title. Keep daily widgets in their documented empty states until authorized daily issues are published. [Content sources](CONTENT_SOURCES.md)
