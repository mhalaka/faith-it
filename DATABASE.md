# Database and authorization model

Faith It uses PostgreSQL 17. Start the localhost development service and apply migrations using the [README](README.md). The migration script takes a database advisory lock and applies each numbered SQL file in its own transaction with a checksum recorded alongside it. A rerun is a no-op when the history agrees. Add a forward migration for edits to an applied schema.

## Roles and schemas

| Connection | Scope |
| --- | --- |
| `DATABASE_URL` | A login that inherits `faith_runtime` only. Public health never connects. Readiness checks for the expected schema and rejects owner, content and RLS-bypassing roles. |
| `MIGRATION_DATABASE_URL` | A separately controlled owner credential used for migrations. A production environment provisions roles and backup access through protected operations. |
| `CONTENT_DATABASE_URL` | A separate login that inherits `faith_content` only. Can register sources, append immutable revisions and review events, and revoke a source through a narrow function. It has no `faith` schema access. |

`faith` stores application accounts and user records. `catalog` stores reference materials, immutable content revisions and decisions. `faith_migrations` holds the locked migration history. These schemas have no public grants. Cross-account tables require explicit feature policies before gaining runtime access.

The connection pool sets `faith.account_id` transaction-locally using an account UUID resolved from a verified identity session. RLS checks ownership on reads and writes. Missing context returns no owned rows, and commit or rollback clears context before pool reuse. Runtime credentials stay server-only and queries are parameterized because RLS relies on trusted code to set the account context correctly.

Migrations `006` and `007` add scoped device sessions, profile photos, privacy and onboarding preferences, and the pending-deletion lifecycle. Only a valid opaque cookie digest resolves session ownership before an account-specific transaction. The session row holds sealed credentials. Identity bootstrap and account deletion use narrowly scoped security-definer functions with fixed search paths.

## Schema map

| Domain | Structures and boundaries |
| --- | --- |
| Accounts | `users` maps a verified external issuer and subject to an internal UUID. `profiles` and `preferences` carry private defaults and per-account settings. Runtime has limited identity columns. Authentication credentials and sessions remain in the identity service. |
| Sourced content | `sources`, `items`, `versions` and `review_events` distinguish rights and theological review from publication. The read function selects the latest published revision and requires current rights for the requested channel. |
| Scripture | `bible_canons`, `bible_books`, `canon_books`, `bible_editions`, `bible_edition_books` and `bible_verses` separate canon order, edition coverage, versification and verse addressing. Edition/book references require matching source provenance. Any alternate edition gets its own identity and label. Book and verse population awaits approved source mapping. |
| Prayer and calendar | `prayer_sections` links traditional or adapted offices to source revisions. `personal_prayers` stores encrypted data. `calendar_events`, `saints` and `saint_biographies` record sourced observances, dates and biographies. Date algorithms and the authority for test fixtures belong to Phase 6. |
| Growth and journal | `goals`, `activities` and `streaks` keep account-owned schedules, events and aggregates. Activity keys are unique per account. `journal_entries` and `journal_attachments` have encrypted data or opaque storage pointers and use owner-scoped relationships. There are no server rows for local-only journals. |
| Plans and memory | `reading_plans`, `reading_plan_steps`, `memory_collections`, `memory_cards` and `memory_reviews` separate assignments, progress and spaced repetition. Composite foreign keys prevent cross-account links. |
| Media and retrieval | `media_assets` stores checksums, object keys and references to licensed versions. `media_progress` belongs to the user. `retrieval_chunks` stores content-version citations and search metadata. When retrieval is built, it must restrict the corpus to eligible current publications and exclude private tables. |
| Fellowship | `friends` uses canonical user pairs. `groups`, `group_memberships`, `group_invitations` and `blocks` form the invitation and moderation substrate. Runtime access to group and friend records remains disabled until group and youth safeguards exist. Invitation tokens are stored as hashes. |
| Communications and payments | `notifications` stores category, template and schedule without private spiritual text. `donations` stores provider reference, amount and lifecycle; card data stays at the provider. Deletion may detach an account from records where lawful retention is required. |
| Sync | `sync_streams`, `sync_receipts` and `sync_changes` reserve account-local ordering, mutation deduplication and record revision/tombstone history. They have no runtime grants until the service uses validated domain adapters. [Sync contract](OFFLINE_SYNC.md) |

The first public release will require real authentication, session lifecycle, managed database TLS and backups, verified storage permissions, and repeatable restore tests. [Deployment](DEPLOYMENT.md) · [Maintenance](MAINTENANCE.md)

## Application shell

Migration `008_application_shell.sql` adds an inbox index and read timestamp, narrow read grants for activities and streaks, and a parameterized title-search function. The inbox allows the runtime to update `read_at` only. All private rows retain forced RLS and account scope. Sent, due records with a recognized template are eligible for the inbox. The newest 50 appear in the UI, and the unread indicator evaluates the full eligible inbox.

`faith.preferences.navigation.slots` holds four unique shortcut IDs. `faith.preferences.dashboard.widgets` holds each supported widget once, in display order, with a visibility flag. Legacy empty preferences resolve to the product defaults. Server validation and section-specific JSON updates preserve other settings. These preferences and the latest inbox items are included in account export and follow account deletion.

The shell reads a current aggregate from `faith.streaks` with `activity_kind = 'overall'`. A positive aggregate must have qualified today or yesterday to display as current. Daily goals use `schedule.frequency = 'daily'` and count only matching owner events whose `local_day` matches the dashboard date. A missing aggregate or schedule yields an empty state. Producers and streak calculation remain part of the growth phase.

`catalog.search_display` filters through `catalog.read_published` before matching localized titles and returns up to 20 current results. It uses the latest published revision, respects source revocation and display rights, and exposes neither draft metadata nor private account data.
