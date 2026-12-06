# Faith It project status

## Current baseline

Phase 1 is on `main` at `ab26cd4`. The requested sequence delivered Midnight & Gold as Phase 2, accounts as Phase 3, and the authenticated shell and dashboard as Phase 4. The original [roadmap](ROADMAP.md) lists accounts under Phase 2 and groups the design system with the shell and dashboard under Phase 3. The [master specification](PROJECT_SPEC.md) and roadmap retain their original scope.

Mark a checkbox when its relevant acceptance criteria have been verified. Record the evidence or linked change alongside the item. Keep incomplete work unchecked and add any dependency to the blocked checklist with the affected feature and the condition needed to unblock it.

## Completed

- [x] Verify the repository, default branch, initial commit and starting files.
- [x] Create permanent repository instructions that require reading the specification, roadmap and status before development tasks.
- [x] Record the complete master specification verbatim.
- [x] Establish twelve implementation phases with dependencies, tasks and acceptance criteria.
- [x] Establish the initial feature and blocker checklist.

### Phase 1 — Architecture, project foundation and content governance

- [x] Evaluate the stack and record decisions for hosting, data, identity, content, offline storage, localization, notifications and testing. [Architecture](ARCHITECTURE.md)
- [x] Establish the localized public PWA entry, versioned API, secure environment configuration, five PostgreSQL migrations, account isolation, CI and test baseline. [Database](DATABASE.md) · [Testing](TESTING.md)
- [x] Establish the 13-record source registry, validated manual JSON and bulk JSON/CSV imports, immutable revisions, protected review and publication, per-channel rights checks and revocation. Verify the workflow with synthetic data. [Content sources](CONTENT_SOURCES.md)
- [x] Establish offline public-shell caching, encrypted account-scoped queue storage and versioned sync contracts. [Offline sync](OFFLINE_SYNC.md)
- [x] Document local setup, security, privacy, operations, deployment and production gates. Preserve the master specification byte for byte. [README](README.md) · [Production checklist](PRODUCTION_CHECKLIST.md)

### Phase 1 verification

On December 6, 2026, a clean working-tree copy passed dependency installation, linting, strict TypeScript, six Node tests and the production build. All five migrations applied on a fresh PostgreSQL 17 database and a rerun detected no new work. Both database tests passed, including account isolation and the content CLI workflow. The 13-source registry imported twice without duplicate records. Two Chromium end-to-end tests passed, covering language selection, Arabic RTL, keyboard focus, automated accessibility and offline shell behavior. npm audit reported zero vulnerabilities and Gitleaks found no secrets. The checks also passed in [GitHub Actions](https://github.com/mhalaka/faith-it/actions/runs/47690897607).

### Requested Phase 2 milestone — Midnight & Gold

- [x] Original wordmark and app icons, accessible light and dark palettes, high-contrast variants and responsive layout tokens.
- [x] Reusable controls, overlays, navigation, feedback states, progress and reading components with adjustable reading size and spacing.
- [x] Automatic appearance, device and user contrast/motion preferences, English/French/Arabic catalogs, logical RTL layout and Latin, Arabic and Coptic reading fonts.
- [x] Interactive development gallery, excluded from production, and documented reuse and verification. [Design system](DESIGN_SYSTEM.md) · [Testing](TESTING.md)

The production build, lint and type checks, eight Node tests, two database tests and six Chromium tests passed locally. Browser checks cover four palette variants, 20 semantic contrast pairs per palette, keyboard and focus behavior, Arabic RTL, reading font loading and layouts at 320, 768 and 1440 pixels. Visual review covered desktop light mode, mobile Arabic dark mode and the French gallery. The production build serves the localized landing page and offline shell.

### Requested Phase 3 milestone — Accounts and authentication

- [x] Require a verified identity and owner-scoped device session for the main app. Verify email/password, confirmation, passwordless email, recovery, TOTP, passkeys, session refresh and expiry, connected-device revocation, and logout against the local identity provider.
- [x] Add skippable multilingual onboarding and personal profile, photo, appearance, language, notifications, Bible and spiritual-goal settings. Enforce conservative visibility and contact defaults for minors and unspecified ages.
- [x] Verify protected export and deletion, owner isolation, validated private photo processing, and time-limited offline access. Store the future journal storage preference and document the client encryption and recovery design.
- [x] Integrate Google, Apple and Microsoft redirect flows behind provider activation. Document managed Supabase, mail, callback, key, passkey and paid enrollment requirements. [Deployment](DEPLOYMENT.md) · [Security](SECURITY.md) · [Privacy](PRIVACY.md)

Local verification passed 8 Node tests, 2 PostgreSQL tests and 11 Chromium tests against GoTrue and Mailpit. Lint, type checking, the production build, the dependency audit and the Gitleaks scan passed. Hosted providers and production mail delivery need configuration and go-live verification. Offline access currently provides the generic app shell and local appearance controls.

### Requested Phase 4 milestone — Authenticated shell and dashboard

- [x] Adaptive signed-in navigation with four account-level shortcuts, the circular More menu and seven feature groups. Header access includes Home, streak, search, notifications, profile, settings and language.
- [x] Protected deep links survive sign-in and onboarding. In-app navigation updates browser history, focus and titles. Reduced motion applies to transitions and dialogs.
- [x] Reorder and toggle widgets by account with drag and keyboard controls. Read real daily goals, recorded streaks and user preferences. Format Gregorian and Coptic civil dates for the device's local day.
- [x] Search localized feature names and authorized published titles. Load daily verse, observance and saint content only from current display-authorized publications with attribution.
- [x] Owner-scoped notification inbox with unread indicator and persisted read state. Generic notification templates keep journal and prayer details out of the inbox.

Local verification passed 8 Node tests, 2 PostgreSQL tests, and 13 Chromium tests, including keyboard navigation, mobile and tablet layouts, Arabic RTL, account isolation and offline regression checks. Lint, type checking and the production build passed. Migration `008` applied and a rerun found the schema current. The dependency audit and Gitleaks scan reported zero findings.

The Bible reader, prayer and journal routes show availability notices. Official daily material needs approved, dated publications. Goal automation and push delivery remain in the corresponding roadmap phases. [Architecture](ARCHITECTURE.md) · [Testing](TESTING.md) · [Content sources](CONTENT_SOURCES.md)

## Pending by phase

### Phase 2 — Accounts, profiles, privacy and security

- [x] Local account gate, verification, recovery, session and device management, onboarding, profiles and privacy preferences delivered in the requested Phase 3 milestone.
- [x] Owner isolation, upload validation, auth throttling, personal export and deletion, secure session handling and privacy documentation.
- [ ] Enable and smoke-test production identity providers, SMTP and operational limits. Keep analytics optional if ever introduced.

### Phase 3 — Design system, application shell and home

- [x] Reusable brand identity, design tokens, reading typography, themes and accessibility preferences delivered in the Midnight & Gold milestone.
- [x] Responsive navigation, customizable bottom destinations, grouped More menu, header access and language switcher.
- [x] Feature and published title search with authenticated, channel-specific catalog access.
- [x] Personalized home widgets, per-account visibility and ordering, and contextual links.
- [ ] Publish approved daily verse, observance and saint records for live use.

### Phase 4 — Bible reader, reading plans and memorization

- [ ] Verified Orthodox canon with book-level editions for NKJV, Louis Segond 1910, Van Dyke and authorized coverage for gaps.
- [ ] Reader navigation and display, multiple selections and highlights, bookmarks, private notes, history, resume, search and translation comparison.
- [ ] Cross-references, commentary, introductions, audio, sharing and offline reading within authorized use.
- [ ] Built-in and personal reading plans, memorization collections, exercises, spaced repetition, weekly verse and review progress.

### Phase 5 — Agpeya, personal prayer and Jesus Prayer

- [ ] Eight Agpeya offices with verified multilingual texts and applicable Coptic content.
- [ ] Guided and continuous prayer, language comparison, authorized audio, text settings, tracking, schedules, reminders and offline access.
- [ ] Traditional and personal prayers, complete and shortened routines, private lists and private prayer requests.
- [ ] Jesus Prayer counter, optional vibration, personal targets and private history.

### Phase 6 — Coptic calendar, Katameros, Synaxarium and fasting

- [ ] Verified dates, feasts, commemorations, liturgical seasons and fasts, with multi-year comparisons against authoritative calendars.
- [ ] Calendar views, timeline, search, countdowns, reminders, explanations and event export.
- [ ] Katameros, Divine Liturgy and related liturgical readings, texts, responses, explanations and hymns.
- [ ] Daily Synaxarium, multilingual biographies, authorized icons and audio, favorites, search, filters, stories and reminders.
- [ ] Official fasting information, recipes and reflections, plus private commitments, history and reminders.

### Phase 7 — Spiritual goals, routines, streaks and private journal

- [ ] Built-in and custom goals and routines, schedules and automatic completion from supported activities.
- [ ] Streaks, minimums, grace days, pauses, milestones, calendars, statistics, charts, heatmaps and yearly recap.
- [ ] Private journal with rich text, prompts, verse/photo attachments, moods, categories, tags, search and export.
- [ ] Cryptographic PIN protection, supported device unlocking, local-only storage and opt-in encrypted synchronization.

### Phase 8 — Spiritual library, hymns, Tasbeha and audio

- [ ] Library categories, search, filters, favorites, history and authorized offline downloads.
- [ ] Tasbeha and hymns with Coptic lyrics, translations, transliteration and licensed recordings or synchronized lyrics where available.
- [ ] Hymn learning, playback speed, playlists and persistent audio controls with queue, progress and supported background playback.

### Phase 9 — Offline-first PWA, synchronization and notifications

- [ ] Installation, icons, standalone app, service worker, shortcuts, deep links, offline navigation, sharing and safe updates.
- [ ] Authorized essential content, optional downloads, storage management and the full offline feature set.
- [ ] Account-scoped mutation queue, secure local storage and logout, conflict and duplicate handling, deletion recovery, expired session handling and foreground fallback.
- [ ] Reminder categories, permissions, quiet hours, time zones, safe previews and supported push behavior.

### Phase 10 — Private fellowship and permitted sharing

- [ ] Friends and requests, invitations, church/youth/private groups, group roles and membership controls.
- [ ] Group Bible plans, spiritual challenges and relevant notifications.
- [ ] Age-appropriate safeguards, friend request visibility, blocking and reporting.
- [ ] Explicit external sharing of authorized content, optional milestones and invitations without exposing private activity.

### Phase 11 — Coptic Orthodox AI Bible assistant

- [ ] Server-side OpenAI integration and retrieval from reviewed, licensed sources with verifiable citations.
- [ ] Multilingual answers, source-type distinctions, uncertainty, pastoral boundaries and conventional resource fallback.
- [ ] Privacy by default, ordinary access without routine quotas, caching, abuse controls, monitoring and spending safeguards.

### Phase 12 — Optional donations, production verification and deployment

- [ ] Optional one-time and recurring donations, provider-hosted payments, verified webhooks, applicable receipts and cancellation.
- [ ] Existing-domain deployment, secure provider configuration, backups, restore and rollback verification.
- [ ] Protected maintenance and incident procedures, complete project documentation and production checklist.
- [ ] End-to-end checks for localization and Arabic RTL, accessibility, performance, security, data isolation, offline sync, licensing, AI citations and production readiness.

## Blocked or awaiting external verification

Phase 1 local verification has no open blockers. Production gates remain open until the required permission, access or configuration is verified.

- [ ] **Canon and licensed content** — Have a designated reviewer approve the complete canon, versification and specific source editions. Full NKJV and Coptic Reader-derived distribution await written permission. Verify audio, sharing, offline and AI rights individually before enabling affected content. Applies to Phases 4–6, 8–9 and 11.
- [ ] **Live integrations** — Managed identity setup needs a project, redirect URLs and any provider or mail credentials. Push, OpenAI and donations need applicable provider configuration, credentials and approvals before live use. Applies to Phases 2, 9, 11 and 12.
- [ ] **Existing domain and hosting** — Production deployment awaits verification of the existing domain, access to configure it, and the selected hosting environment. Applies to Phase 12.
- [ ] **Donation tax status** — Any claim of tax deductibility awaits confirmation of applicable legal status. Applies to Phase 12.

## Decisions to record during implementation

- [x] Phase 1 stack and provider candidates, initial rights research and authorization/sync boundaries. [Architecture](ARCHITECTURE.md) · [Content sources](CONTENT_SOURCES.md) · [Offline sync](OFFLINE_SYNC.md)
- [ ] Final source, edition, canon coverage, theological review and licensing decisions.
- [ ] Live provider approvals, account and device lifecycle, journal key management and synchronization rollout.
- [ ] Release evidence, remaining blockers and production enablement decisions.
