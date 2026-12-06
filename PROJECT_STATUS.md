# Faith It project status

## Current baseline

The GitHub repository `mhalaka/faith-it` was inspected at `243cd1f` on `main`. The initial commit contains `README.md`. Application implementation is pending the user's first implementation task. The [specification](PROJECT_SPEC.md) and [roadmap](ROADMAP.md) contain the requirements and acceptance criteria.

Mark a checkbox when its relevant acceptance criteria have been verified. Record the evidence or linked change alongside the item. Keep incomplete work unchecked and add any dependency to the blocked checklist with the affected feature and the condition needed to unblock it.

## Completed

- [x] Verify the repository, default branch, initial commit and starting files.
- [x] Create permanent repository instructions that require reading the specification, roadmap and status before development tasks.
- [x] Record the complete master specification verbatim.
- [x] Establish twelve implementation phases with dependencies, tasks and acceptance criteria.
- [x] Establish the initial feature and blocker checklist.

## Pending by phase

### Phase 1 — Architecture, project foundation and content governance

- [ ] Evaluate the stack and record decisions for hosting, data, identity, content, offline storage, localization, notifications and testing.
- [ ] Establish the application structure, versioned migrations, secure environment configuration, CI and test baseline.
- [ ] Establish the content registry, source and rights review, validated manual and bulk imports, versioning and protected publication workflow.
- [ ] Document installation, setup, architecture, database, content sources and testing as the foundations are verified.

### Phase 2 — Accounts, profiles, privacy and security

- [ ] Account gate, secure sign-in providers and methods, verification, recovery, sessions and device management.
- [ ] Skippable onboarding, profile details, preferences and visibility.
- [ ] Server authorization, database least privilege, secure storage and sessions, upload validation and abuse prevention.
- [ ] Data export and deletion, consent, optional privacy-preserving analytics, threat model, encryption and recovery documentation, and dependency and secret scanning.

### Phase 3 — Design system, application shell and home

- [ ] Brand, respectful Coptic Orthodox imagery, design tokens, reading typography, themes and accessibility preferences.
- [ ] Responsive navigation, customizable bottom destinations, grouped More menu, header access and language switcher.
- [ ] Authorized global search with per-account safeguards.
- [ ] Personalized home widgets, official daily content and contextual links, with per-account visibility and ordering.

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

The documentation setup has no blockers. The following production gates remain open until the relevant permission, access or configuration is verified. Phase work that has no external dependency can proceed when authorized.

- [ ] **Licensed content availability** — Production display, sharing, offline distribution, audio playback and AI retrieval for affected resources await source and permission verification. Record rights and review status by edition and use in the content-source registry. Applies to Phases 1, 4–6, 8–9 and 11.
- [ ] **Live integrations** — Production use of optional sign-in providers, push services, OpenAI and donations awaits provider selection and verification of required configuration, credentials and any approvals. Keep dependent paths gated as applicable. Applies to Phases 2, 9, 11 and 12.
- [ ] **Existing domain and hosting** — Production deployment awaits verification of the existing domain, access to configure it, and the selected hosting environment. Applies to Phase 12.
- [ ] **Donation tax status** — Any claim of tax deductibility awaits confirmation of applicable legal status. Applies to Phase 12.

## Decisions to record during implementation

- [ ] Stack, hosting, provider choices and major architectural trade-offs.
- [ ] Source, edition, canon coverage, theological review and licensing decisions.
- [ ] Account privacy, journal encryption and recovery, and client synchronization boundaries.
- [ ] Release evidence, remaining blockers and production enablement decisions.
