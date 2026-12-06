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

Before enabling user accounts, add reviewed session, cookie and CSRF controls, account recovery and revocation, abuse prevention and production identity tests. Before journal sync, verify client key derivation, unlock, rotation and recovery behavior. If keys or connections are exposed, disable the affected feature, revoke or rotate credentials and verify the data boundary before restoring it. [Maintenance](MAINTENANCE.md) · [Production checklist](PRODUCTION_CHECKLIST.md)
