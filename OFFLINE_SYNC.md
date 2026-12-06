# Offline data and synchronization

## Implemented boundary

The generated worker caches an explicit, versioned list of public shell assets. On a network failure it may load the public HTML shell at a known account route. The browser verifies a short-lived, P-256-signed permit stored in IndexedDB, checks its origin and device-session marker, and only then enables the generic offline app view. The permit expires within one day. Account and shell APIs, personal dashboard widgets, notifications and cross-origin resources stay on the network. The worker activates a new cache after the previous worker can retire and removes the older shell caches. Failed worker registration leaves online routes usable.

Offline logout clears IndexedDB access and writes a logout marker. The application honors the marker after reconnecting and revokes the server session. Server-side device revocations take effect on the next online request. An already disconnected device may retain its generic shell permit until expiration. This early permit does not grant access to profile data, journal entries, or account changes.

The IndexedDB queue is an account-scoped storage primitive awaiting the authenticated lifecycle. It encrypts each validated mutation with a caller-supplied non-extractable AES-GCM key, a fresh random IV and account/mutation-bound associated data. It supports ordered enqueue, retry reads, acknowledgement, close and deletion. Its database name and mutation IDs are identifiers, and encryption does not protect a user while an active key is accessible to compromised same-origin code. A local-only journal payload is excluded from the wire contract, and local-only vaults must bypass this queue altogether.

## Protocol version 1

The typed request and response schemas live in `src/shared/sync.ts`. The eventual API will derive account scope from the authenticated session and bind it to the device and cursor. The contract accepts up to 50 distinct mutations, and returns authoritative applied/conflict/rejected receipts and a paginated change or tombstone feed. Both clients and servers must enforce serialized request byte limits. Every feature adapter will validate its own payload and use a field allowlist before writing.

| Scenario | Service contract |
| --- | --- |
| First write or retry | `baseVersion` is zero for a new record. Each request has a stable UUID mutation ID. Store its canonical payload hash and result under the account in the same transaction as the domain change. An identical retry replays the receipt and a reused ID with different input yields `ID_REUSED`. |
| Ordering and paging | Serialize writes on the relevant account stream row. Use account-local monotone sequences and authenticated opaque cursors. Return `hasMore` when more changes are available. An invalid or expired cursor triggers a scoped resnapshot. |
| Conflicts | Compare the requested base version with the current record version and retain the client mutation on conflict. Feature-specific merge policy can offer the server revision or a new user-approved write. Journal content stays encrypted and can be reconciled on the client. |
| Deletes | Write a versioned tombstone as part of the same transaction. Retain it long enough for supported offline intervals. Older clients must resnapshot after retention expiry so deleted data cannot be resurrected. |
| Interrupted sync | Fetch pages and acknowledge local mutations only after a successful durable receipt. Retry transport errors with bounded backoff. Defer writes when a session expires, reauthenticate the same account before sending, and use foreground sync when background execution is unavailable. |
| Logout and account switch | Stop in-flight jobs, clear private in-memory state, close account handles across tabs and remove or deliberately lock eligible offline data under that account's key. An unrelated account must never be able to reuse the namespace credentials. Local-only vault deletion must follow the user's explicit data choice. |

Phase 2 owns session and device trust. Phase 9 wires domain handlers, cursor signing, key lifetime, cross-tab teardown, tombstone retention and production recovery. Offline content downloads must recheck per-edition rights and expiry while online. Revocation cannot claw back copies already delivered to an offline device. [Database](DATABASE.md) · [Privacy](PRIVACY.md)
