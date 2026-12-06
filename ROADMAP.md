# Faith It implementation roadmap

The repository starts at commit `243cd1f` with a README. The twelve phases below implement [PROJECT_SPEC.md](PROJECT_SPEC.md). Track evidence, decisions and blockers in [PROJECT_STATUS.md](PROJECT_STATUS.md).

## How to execute a phase

Before each phase, read the specification, roadmap and status checklist. Inspect the current implementation, review blockers and decisions, and confirm dependencies and acceptance criteria. Begin only the work authorized by the current task.

Every phase with user-facing work must deliver real functionality through its normal entry points, integrate the database and services where required, and cover loading, empty, success and error states. Verify English, French, Arabic RTL, Coptic text where applicable, responsive layouts, keyboard and screen-reader access, user isolation, and offline behavior relevant to the phase. Add and run automated tests, retest earlier flows, fix regressions and update the affected documentation. Record failed checks and incomplete work. Use feature flags for external dependencies and keep unavailable content out of released features.

## Phase 1 — Architecture, project foundation and content governance

**Dependencies** — The repository baseline and the master specification.

### Tasks

- Evaluate frontend, backend, database, authentication, hosting, object storage, offline storage, localization, notifications and testing. Record trade-offs around open source, cost and free tiers, mobile performance, maintainability, scalability and future native clients.
- Establish the typed project structure, reusable components, service boundaries, migrations, environment validation, dependency management, CI checks and test foundations. Document setup and configuration with a secret-free `.env.example`.
- Create the content-source registry and a permission model for display, offline distribution, sharing, audio and AI retrieval. Record source, rights holder, URL, edition, language, license, permitted uses, offline/audio/AI rights, attribution, verification date and review status.
- Investigate recognized Coptic Orthodox and authorized publisher sources. Use Coptic Reader to inform coverage and organization within its permissions. Include the full canon, the Agpeya, Katameros, Synaxarium, liturgies of St. Basil, St. Gregory and St. Cyril, Holy Psalmody, Tasbeha, Difnar, seasonal resources, Holy Week, Pascha, sacramental texts and Coptic language resources.
- Set up protected manual and bulk JSON/CSV import, content versioning, and a draft, theological review, approval and publication workflow through the repository and backend. Establish private maintenance tooling, migrations and runbooks without adding an administration interface.

### Acceptance criteria

- A clean checkout can follow the documented setup and run baseline build, checks, tests and migrations without committing secrets. The architecture explains key decisions, boundaries and upgrade paths.
- Imports validate input and preserve provenance and versions. A representative item can pass through the authorized review workflow. An unapproved or unlicensed item cannot be published or distributed through a restricted channel.
- Initial architecture, database, content-source and testing documentation is available. External source or provider dependencies are recorded with their release conditions.

## Phase 2 — Accounts, profiles, privacy and security

**Dependencies** — Phase 1 stack, migrations and secure configuration.

### Tasks

- Gate the main application behind authentication. Implement feasible sign-in options from the specification, including email/password, Google, Apple, Microsoft, passwordless email, passkeys and two-factor authentication. Cover email verification, recovery, device and session management, and documented fallbacks or external blockers.
- Build skippable personalized onboarding and profile settings for picture, display name, patron saint, home church, language, preferred Bible translation, goals, dashboard, navigation, notifications and profile visibility. Integrate downstream preferences as their features ship.
- Enforce least-privilege access, server authorization, encrypted transport and storage, sensitive-field protections, secure sessions, validation and abuse prevention. Define the existing-account offline trust model for Phase 9.
- Build account deletion, personal data export and consent controls. Make any analytics optional and privacy-preserving, and validate uploads. Document threat model, privacy architecture, encryption limitations and recovery procedures. Add dependency and secret scanning.

### Acceptance criteria

- Unauthenticated requests cannot enter the main app. Supported login, verification, recovery and session/device revocation flows pass tests, and feasible provider limitations are visible in the status checklist.
- Users can skip onboarding, edit and persist available preferences, control visibility, export their data and request deletion. Access tests prove that accounts and ordinary support roles cannot read another account's restricted data.
- Tests cover input and file validation, session expiry, least privilege and account isolation. Operational guidance protects religious and personal data, including journals and prayers.

## Phase 3 — Design system, application shell and home

**Dependencies** — Phase 1 foundations and Phase 2 identity and preferences. Daily content widgets integrate with Phases 4–6 as authorized sources become available.

### Tasks

- Create the Faith It wordmark with a subtle cross, respectful Coptic Orthodox visuals, typography for the interface and spiritual reading, and reusable accessible tokens based on Midnight, Gold, Ivory, Slate and the proposed dark surface. Implement light, dark, automatic, high-contrast and reduced-motion controls, plus adjustable reading size and spacing.
- Build the adaptive shell and mobile header access to the logo, streak, profile, settings, notifications, global search and language switcher. Add customizable bottom destinations with the central circular More menu and the specification's Scripture, Prayer and Worship, Coptic Life, Spiritual Growth, Resources, Fellowship and Support groups.
- Build authorized global search for features and approved content. Add user-owned indexes only where appropriate and protect private data from cross-account retrieval.
- Build a customizable home with greeting, streak, daily verse, Gregorian and Coptic dates, observance, goals and saint of the day. Persist ordering and visibility, and connect contextual links to readings, fasting, prayers and resources as those features become available.

### Acceptance criteria

- The shell is operable by keyboard and screen reader and at common mobile, tablet and desktop widths. Arabic RTL, theme settings, readable contrast, focus, motion settings and touch targets are verified.
- Navigation and dashboard preferences persist per account. Released menu controls reach working destinations. Home widgets show correct data when their dependencies ship and handle unavailable or empty states clearly.
- Global search respects content and account permissions. Cross-account search and private data leakage checks pass. The design system documents tokens, typography, layout and interaction patterns.

## Phase 4 — Bible reader, reading plans and memorization

**Dependencies** — Published canon definitions, authorized editions and associated rights from Phase 1, plus account and shell support. Phase 9 completes shared offline synchronization.

### Tasks

- Model the complete verified Coptic Orthodox canon, including deuterocanonical books. Map English NKJV, French Louis Segond 1910 and Arabic Van Dyke coverage by book, with explicit edition labels and authorized alternatives for gaps when available.
- Build testament, book and chapter navigation, continuous and selectable verse modes, multi-selection, highlights in multiple colors, bookmarks, personal verse notes, comparison, full search, resume and history. Add reading controls, distraction-free mode, cross-references, Orthodox commentary, introductions and licensed audio.
- Add copy and share controls and customizable verse images subject to edition permissions. Enable authorized offline reading and register owned reading activity with the progress model.
- Create Bible in one year, New Testament in one year, Old Testament, Gospels, Psalms and Proverbs, thematic, Coptic fasting and custom plans. Add flashcards, fill-in-the-blank, recitation, spaced repetition, a weekly verse, personal collections, review history and progress.

### Acceptance criteria

- Verified samples cover canon structure, verse addressing, translation comparison and edition gaps. A missing or unauthorized book, text, audio track or share capability shows accurate availability and edition information.
- Users can navigate, search, select, highlight, bookmark, note, resume, compare and share permitted verses. Authorized downloaded text opens offline. Personal state remains isolated between accounts.
- Sample plan and memorization journeys verify scheduling, progress, review history and correct duplicate handling when synchronized.

## Phase 5 — Agpeya, personal prayer and Jesus Prayer

**Dependencies** — Reviewed prayer texts and optional narration rights, accounts and shell. Phase 9 integrates shared synchronization and notifications.

### Tasks

- Publish the First, Third, Sixth, Ninth, Eleventh and Twelfth Hours, Midnight Prayer and Prayer of the Veil in authorized English, French and Arabic editions, with Coptic where applicable.
- Build continuous and guided modes, language comparison, authorized audio narration, adjustable text, distraction-free reading, resume and completion tracking. Suggest the prayer hour using local time and support schedules, liturgical-season links, reminders and authorized offline access.
- Add complete and shortened routines, personal prayer lists and categories for morning, evening, Communion, meals, repentance, thanksgiving, guidance, the sick and the departed. Support custom prayers and private prayer requests.
- Add a digital Jesus Prayer rope with tap counting, optional supported vibration, personal targets and private history.

### Acceptance criteria

- All eight Agpeya offices can be represented and verified against their authorized texts. The interface identifies traditional Church prayer, personal prayer and shortened routines. Progress, completion and time-based suggestions behave correctly across local-time boundaries.
- Approved prayer texts open offline. Private prayer lists, requests and Jesus Prayer history are isolated; reminder previews exclude private details. Counter, target and optional vibration paths work or degrade gracefully.

## Phase 6 — Coptic calendar, Katameros, Synaxarium and fasting

**Dependencies** — Authoritative multi-year calendar references, reviewed liturgical material and licensed icons or media where used. Builds on the reading and prayer flows.

### Tasks

- Implement Gregorian/Coptic conversion, movable feasts, major and minor feasts of the Lord, saints, seasons and fasting periods. Add monthly/yearly views, daily and upcoming timelines, countdowns, search, event export, reminders and explanatory content.
- Publish authorized Divine Liturgy, Vespers, Matins, Sunday, Holy Week and Pascha readings. Add liturgical texts, Divine Liturgy explanations and responses, hymns and seasonal recommendations.
- Implement the daily Synaxarium with multilingual biographies, authorized icons and narration, search and filters, favorites, shareable stories, related teachings and reminders.
- Add daily fasting status, explanations, remaining days, food guidelines, reflections and recipes. Support optional private commitments, history and reminders. Connect home widgets and liturgical links.

### Acceptance criteria

- Automated cases verify dates, movable feasts and fasting across multiple years against authoritative Coptic Orthodox calendars, including relevant year/day boundaries. Search, timeline, countdown and export agree with the same date engine.
- Daily reading and Synaxarium views resolve correct dates and authorized content. Calendar and downloaded Synaxarium work offline within Phase 9's supported scope.
- Official practices, personal commitments and pastoral exceptions are clearly distinguished. Fasting history is private, and only authorized content can be shared or played.

## Phase 7 — Spiritual goals, routines, streaks and private journal

**Dependencies** — Phase 2 privacy controls and activity sources from Phases 4–6. Final cross-device synchronization is verified in Phase 9.

### Tasks

- Support scheduled or custom goals and routines for Bible reading, Agpeya, morning/evening prayer, memorization, journaling, fasting, Jesus Prayer, spiritual reading, hymns, acts of kindness/service and custom activities. Automatically recognize supported activities and use daily, weekly, selected-day and custom schedules.
- Build current and longest streaks, daily minimums, individual activity streaks, weekly consistency, grace days, pauses, milestones and encouraging messages. Add the activity calendar, period statistics, reading and prayer history, completion charts, memorization stats, heatmaps and yearly recap.
- Implement private rich-text journaling with prompts, verse and photo attachments, moods, gratitude, prayer and reflection entries, tags, categories, search and export.
- Provide cryptographic PIN locking, supported passkey or biometric unlocking, local-only storage and opt-in encrypted synchronization. Keep journal text out of analytics, previews, external search indexes and default AI requests.

### Acceptance criteria

- Scheduled goals and automatic completion produce correct statistics across time-zone changes, grace days, pauses, retries and duplicate events. The interface measures personal consistency without rankings, leaderboards or guilt-inducing messages.
- Tests verify journal encryption and meaningful PIN protection, supported unlock and recovery behavior, attachment validation, authorized export and account isolation. Local-only entries remain on the device, and opt-in cloud synchronization follows the documented encryption model.
- A user can create, find, attach to, lock, unlock and export private entries. Privacy tests verify that analytics, notifications and default AI flows receive no journal text.

## Phase 8 — Spiritual library, hymns, Tasbeha and audio

**Dependencies** — Reviewed sources and media permissions from Phase 1, plus the application shell and relevant liturgical links.

### Tasks

- Build the library categories in the specification, including Coptic Orthodox books, Church and Desert Fathers, Orthodox teachings, sermons, podcasts, history, apologetics, sacraments, beginner resources and children/family resources. Add search, filters, favorites, history and authorized offline downloads.
- Publish authorized Tasbeha, annual, seasonal and Divine Liturgy hymns with Coptic lyrics, English/French/Arabic translations, transliteration, audio and synchronized lyrics when available.
- Add hymn learning, adjustable playback speed, playlists, individual controls and a persistent player with queue and progress. Support background and offline playback where browser capabilities and licenses permit.

### Acceptance criteria

- Authorized library and hymn records retain edition, language and attribution. Users can discover resources and save their own favorites and history. Offline download and playback respect item-specific rights.
- The player carries queue and progress across navigation, supports speed and playlists, and handles supported interruption and background behavior. Lyrics, translations and synchronized timing are verified for representative licensed items.

## Phase 9 — Offline-first PWA, synchronization and notifications

**Dependencies** — Phase 2 account isolation and Phase 4–8 content and data flows, with offline rights recorded for each distributable resource.

### Tasks

- Add the manifest, icons, standalone mode, service worker, shortcuts, deep links, offline navigation and status, native sharing and safe update handling. Validate installation on Android, iOS, iPadOS, Windows and macOS where supported.
- Build download and storage management for essential authorized text and optional media. Cover Bible, prayers, Coptic calendar, downloaded Synaxarium, journal, goals, bookmarks/highlights, memorization, books/hymns and plans.
- Complete the account-scoped offline mutation queue and foreground fallback. Handle retries, deduplication, conflicts, deletions, expired sessions, interruptions and logout isolation. Limit caching of authenticated responses and preserve local-only journal settings.
- Add push permissions, timezone-aware scheduling, categories and quiet hours. Cover daily verse, Agpeya, goals, plans, memorization, feasts, fasting, saints, group activities, friend requests and milestones. Enable community reminders with Phase 10.

### Acceptance criteria

- A previously authenticated user can use the offline features with eligible data, then sync after reconnecting. Tests cover interrupted and repeated sync, simultaneous changes, tombstones, expired authentication, account switching and logout without private cache leakage.
- Installation, offline navigation, deep links, storage cleanup and safe updates are verified against the supported browser matrix. Unsupported background capabilities use documented fallbacks.
- Reminders respect permission, category, quiet hours and local timezone across relevant time changes. Preview tests verify that journal and prayer details are excluded. The offline sync documentation records data boundaries and recovery behavior.

## Phase 10 — Private fellowship and permitted sharing

**Dependencies** — Phase 2 accounts and privacy, Phase 4 plans, Phase 7 progress and Phase 9 notification controls.

### Tasks

- Build friends, friend requests and invitation-only spiritual, church and youth groups. Support roles, owner and moderator controls, membership permissions, invitations, group Bible plans and spiritual challenges.
- Build friend request visibility, blocking and reporting, with age-appropriate safeguards that prevent unrestricted adult-to-child contact and limit exposure of personal data. Route reports through protected operational workflows.
- Support optional external sharing of permitted Bible text/images, saints' stories, spiritual quotes, feast greetings, reading plans, personal milestones and Faith It invitation links.

### Acceptance criteria

- Tests cover unauthorized group access, invitation redemption, role changes, removed members, blocking, reports and youth protections. Group details and private personal activity do not become discoverable or shared by default.
- Group plans, challenges and relevant notifications function for eligible members. External shares require explicit user intent and meet privacy and content permissions. The released community has no public feed or spiritual rankings.

## Phase 11 — Coptic Orthodox AI Bible assistant

**Dependencies** — Phase 1 approved AI retrieval rights and reviewed corpus, account and privacy controls, and configured OpenAI service credentials and cost safeguards.

### Tasks

- Integrate OpenAI through a secure server-side service. Build a retrieval system over eligible Orthodox sources with traceable citations and edition provenance. Keep private user information out by default.
- Build English, French and Arabic answers that distinguish Scripture, patristic teachings and commentary, acknowledge uncertainty and refer personal pastoral or sacramental matters to a priest. Add clear unavailable states with links to conventional spiritual resources.
- Allow ordinary use without subscriptions or routine daily question quotas. Add proportionate anti-abuse controls, safe caching, monitoring, cost alerts and emergency spending safeguards.

### Acceptance criteria

- A reviewer can verify citations and distinctions between source and explanation in each supported language. Tests cover unsupported claims, invented quotations, ambiguous sources, pastoral boundaries, outages and uncertain answers.
- Credentials stay server-side, retrieval respects source rights, and private data stays outside default requests. Ordinary requests remain available without a routine daily quota when the service is healthy. Abuse controls, alerts, emergency limits and fallback paths are verified.

## Phase 12 — Optional donations, production verification and deployment

**Dependencies** — Earlier acceptance checks and release gates, approved hosting and domain access, authorized donation provider setup, and recorded decisions on remaining external blockers.

### Tasks

- Implement optional one-time and recurring donations through hosted payment flows, verified webhooks, applicable receipts and recurring cancellation. Keep spiritual features free and ad-free, keep raw card data out of Faith It, and make tax-deductibility claims only with established legal status.
- Validate deployment on the existing domain, secure environment configuration, backups and restores, migration procedures, and release or rollback steps. Complete operational procedures for accounts, abuse, content, notifications, donations, feature flags, AI, backups and incident response without public operational tools or an admin UI.
- Complete the required documentation listed in PROJECT_SPEC.md, including setup, deployment, maintenance, tests and the production checklist. Run end-to-end regression, privacy, security, browser/device, accessibility, localization/RTL, performance, offline and synchronization checks. Review source verification, licensing and AI citation traceability.

### Acceptance criteria

- In a provider test environment, one-time and recurring flows, applicable receipts, cancellation, webhook signature checks and duplicate-event handling work. Live enablement requires confirmed provider setup and any applicable legal decisions.
- Deployment and rollback instructions are validated, and a backup can be restored in a controlled environment. The existing domain is used when authorized and configured. Operational tools stay protected.
- The production checklist verifies the full definition of done in PROJECT_SPEC.md. Approved features pass their release checks or have explicit external blockers. Released flows use working controls, tests pass, and current blockers are visible in PROJECT_STATUS.md.
