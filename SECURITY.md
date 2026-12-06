# Security model

## Threats and Phase 1 controls

| Threat | Phase 1 control |
| --- | --- |
| Cross-account access or a missing SQL owner filter | The server uses parameterized SQL, internal identity and transaction-scoped account context. PostgreSQL uses forced RLS, owner-scoped foreign keys and minimal table and column grants. Community, journal, sync and payment access stays disabled until their feature-specific controls are implemented. |
| Accidental draft exposure or rights escalation | The web login cannot read raw sources or revisions. The content role cannot read the app schema. The publication gate and channel-specific read function check current source rights. SQL review history is append-only for the operator. |
| Exposure of server credentials | Separate runtime, migration and content connection strings. `VITE_` is reserved for public configuration. Production database connections require TLS certificate and host verification. API errors discard internal connection and request details. |
| Browser injection or unintended data retention | Static content is served from the build directory with a same-origin CSP. The API is non-cacheable. The worker caches only a fixed public list. Private queue data is written as authenticated ciphertext. |
| Compromised dependencies and accidental secrets | Locked dependency graph, audit, Gitleaks and pinned GitHub Actions. PR checks require only `contents: read` and use disposable local database credentials. |

The database still trusts application code to select the authenticated account and only run parameterized statements. Roles with table ownership or database administration capabilities are a separate controlled boundary. Environment-based development credentials are intentionally loopback-only and must not be reused on hosted services. Keep operator access private, individual and revocable. Reports should use the project's private reporting path or a maintainer contact, without posting credentials or private account data to a public issue.

## Identity and session controls

- Supabase Auth verifies identity. New passwords require at least 12 characters and stay within the provider's bcrypt input limit. Verification, recovery and social OAuth use PKCE, with provider-side codes and sealed verifier state. Recovery sessions grant password changes only. An enrolled TOTP factor must be verified before ordinary access, including during recovery.
- The browser receives a random, HttpOnly, `SameSite=Lax` session cookie. HTTPS uses the Secure `__Host-` prefix. PostgreSQL holds its SHA-256 lookup digest and AES-256-GCM-encrypted provider tokens. Sessions have a 30-day absolute limit and a seven-day idle limit. Pending recovery and MFA sessions expire after 15 minutes. Rotating the session encryption key invalidates existing sealed sessions and requires reauthentication.
- Sensitive writes require the configured Origin and validated payloads. Auth routes have request throttling alongside provider quotas. PostgreSQL row locks serialize token refresh. Keep passwords, OTP codes, OAuth codes, cookies, provider tokens and uploaded bytes out of ingress and application logs. Configure production ingress limits before scaling across instances.
- Logout and connected-device revocation delete the application session immediately. Provider refresh-token revocation is best-effort after the local grant is removed. Password reset and first-time TOTP activation revoke other application sessions. Changes to security factors and account deletion require a sign-in within the last five minutes.
- Deletion locks the account before calling the provider and removing application data. Failed provider or database operations leave the account locked and expose a retry to the current device. Profile photos are size-bounded, decoded, pixel-limited and re-encoded without original metadata. Photo reads and exports are owner-scoped and non-cacheable.

Production sign-in requires verified HTTPS, a configured identity project, mail delivery, provider-specific tests and securely stored keys. Before journal sync, verify client key derivation, unlock, rotation and recovery behavior. If keys or connections are exposed, disable affected features, revoke or rotate credentials, and verify the data boundary before restoring them. [Deployment](DEPLOYMENT.md) · [Maintenance](MAINTENANCE.md)

The application shell accepts return destinations only within its registered `/app` routes. Session scope is checked on protected document requests and on each shell API request. Layout and inbox writes use the existing origin check, validated input and forced row isolation. Catalog search and reading recheck current publication and display rights. [Architecture](ARCHITECTURE.md)
