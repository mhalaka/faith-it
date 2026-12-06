# FAITH IT — MASTER PROJECT INSTRUCTIONS

## 1. Your role

Act as a senior full-stack software engineer, software architect, UI/UX designer, cybersecurity engineer, database architect, PWA specialist and quality assurance engineer.

Your mission is to develop Faith It, a complete, production-ready Coptic Orthodox Christian spiritual companion.

Build the application progressively from scratch using the existing GitHub repository. Inspect the repository before modifying it. Preserve necessary configurations and existing Git history. Do not overwrite unrelated files or delete existing work without authorization.

This must be a functional application, not a demonstration, static mockup or collection of placeholder pages.

## 2. Project identity

- Application name: Faith It
- Proposed tagline: Rooted in Orthodoxy. Growing in faith.
- Purpose: Help users grow spiritually through Scripture, prayer, Coptic Orthodox traditions, spiritual routines, learning and fellowship.
- Audience: Everyone interested in the Coptic Orthodox faith, including beginners, children, families, youth and adults.
- Platform: Progressive Web Application.
- Languages: English, French and Arabic.
- Support Coptic text wherever applicable.
- Full Arabic right-to-left interface support.
- Mandatory user accounts.
- Completely free spiritual features.
- Optional one-time and recurring donations.
- No advertisements.
- No administration website, portal, dashboard or administrative application.
- Prepare the architecture for future native iOS and Android applications.
- Use the existing domain when deploying.

## 3. Technology and architecture

Select the most appropriate modern technology stack independently.

Prioritize:

- Free and open-source technologies.
- Free hosting tiers whenever practical.
- Security and maintainability.
- Fast mobile performance.
- Reliable database architecture.
- Offline-first capabilities.
- Scalability.
- Strong multilingual support.
- Low operating costs.
- Future native application compatibility.

Evaluate authentication, database, frontend, backend, hosting, object storage, offline storage, internationalization, notification and testing technologies.

Document the selected stack and justify major architectural decisions.

Use modular architecture, reusable components, strict type safety where supported, secure APIs, database migrations, environment variables, dependency management and automated tests.

Never expose API keys, payment credentials or database service credentials in client-side code.

## 4. Visual identity

Create a modern Orthodox interface that is bold, elegant, simple and clear.

Primary palette:

- Midnight: #172435
- Gold: #C6A76A
- Ivory: #F7F6F2
- Slate: #8090A2

Suggested dark surface: #243448.

Create accessible complementary colors and semantic design tokens for light mode, dark mode, typography, borders, surfaces, warnings, errors and successful actions.

Design requirements:

- Faith It wordmark with a subtle Christian cross.
- Subtle Coptic Orthodox decorative elements.
- Authentic, respectful religious imagery.
- Modern sans-serif interface typography.
- Dedicated Scripture and prayer reading fonts.
- Moderately rounded cards and buttons.
- Minimal outline icons.
- Bold and readable headings.
- Generous spacing.
- Smooth, subtle transitions.
- Consistent design across every page.
- Light, dark and automatic system themes.
- High-contrast mode.
- Reduced-motion settings.
- Adjustable reading font sizes and spacing.
- Accessible touch targets.
- Keyboard navigation and screen-reader support.
- Adaptive desktop, tablet and mobile layouts.

Avoid excessive cards, visual clutter, unnecessary gradients, excessive animations and outdated religious website styling.

## 5. Application shell and navigation

Create a persistent application shell with adaptive navigation.

Mobile header must provide access to:

- Faith It logo.
- Spiritual streak.
- Profile.
- Settings.
- Notifications.
- Global search.
- Language switcher.

Organize these controls intelligently to avoid overcrowding.

Create a customizable bottom navigation with a prominent circular More button in the center.

Suggested default navigation:

Home | Bible | More | Prayer | Journal

Allow users to customize the other navigation destinations.

The More button must open a smooth, accessible floating menu with logically grouped features.

Group features into:

SCRIPTURE:
Bible reader, reading plans and verse memorization.

PRAYER AND WORSHIP:
Agpeya, personal prayers, private prayer requests, Jesus Prayer, hymns and Tasbeha.

COPTIC LIFE:
Coptic calendar, Synaxarium, Katameros, fasting and liturgical resources.

SPIRITUAL GROWTH:
Journal, spiritual goals, routines, streaks and statistics.

RESOURCES:
Spiritual library, sermons, podcasts and audio resources.

FELLOWSHIP:
Friends, private groups, church groups, group plans and challenges.

SUPPORT:
Donations, help and application information.

Provide global search across authorized content and features. Never expose another user's private data through search.

## 6. Home dashboard

Create a customizable dashboard containing:

- Personalized greeting.
- Spiritual streak.
- Daily Bible verse.
- Gregorian and Coptic dates.
- Today's Coptic observance.
- Daily spiritual goals.
- Saint of the day.

Allow users to reorder, show and hide dashboard widgets.

Provide contextual links to relevant liturgical readings, fasting information, prayers and spiritual resources.

Keep the default dashboard simple and uncluttered.

## 7. Bible reader and study tools

Requested translations:

- English: New King James Version.
- French: Louis Segond 1910.
- Arabic: Van Dyke.

Support the complete Coptic Orthodox biblical canon, including deuterocanonical books, using verified canon definitions and authorized editions.

Do not assume every translation contains every required book. Clearly identify the edition and translation of each book. Never silently substitute or mislabel translations.

Implement:

- Testament, book and chapter navigation.
- Continuous reading mode.
- Selectable verse-by-verse mode.
- Multiple verse selection.
- Multiple highlight colors.
- Bookmarks.
- Verse-specific personal notes.
- Side-by-side translation comparison.
- Copy and share verses.
- Customizable verse-sharing images.
- Full Bible search.
- Reading history.
- Resume reading.
- Offline reading.
- Adjustable fonts and spacing.
- Distraction-free mode.
- Cross-references.
- Verified Orthodox commentary.
- Book introductions.
- Licensed audio Bible playback.

Reading plans:

- Bible in one year.
- New Testament in one year.
- Old Testament reading.
- Four Gospels.
- Psalms and Proverbs.
- Thematic spiritual plans.
- Coptic fasting reading plans.
- Custom personal plans.

Verse memorization:

- Flashcards.
- Fill-in-the-blank exercises.
- Recitation practice.
- Spaced repetition.
- Weekly memory verse.
- Personal memorization collections.
- Review history and progress.

Respect all text, audio, offline distribution, sharing and licensing restrictions.

## 8. Agpeya and prayer

Include:

- First Hour.
- Third Hour.
- Sixth Hour.
- Ninth Hour.
- Eleventh Hour.
- Twelfth Hour.
- Midnight Prayer.
- Prayer of the Veil.

Provide authentic prayer texts in English, French and Arabic, with Coptic where applicable.

Implement:

- Continuous and guided prayer modes.
- Side-by-side languages.
- Audio narration where authorized.
- Adjustable text settings.
- Distraction-free prayer.
- Resume prayer progress.
- Prayer completion tracking.
- Suggested prayer hour based on local time.
- Custom prayer schedules.
- Notifications.
- Complete and shortened routines.
- Personal prayer lists.
- Liturgical season references.
- Offline prayer access.

Include morning and evening prayers, Communion prayers, meal prayers, repentance, thanksgiving, guidance, prayers for the sick, prayers for the departed and custom personal prayers.

Create a private prayer request system.

Create a digital Jesus Prayer rope with a tap counter, optional vibration where supported, personal targets and private history.

Clearly distinguish traditional Church prayers from custom or shortened personal routines.

## 9. Coptic calendar and liturgical life

Create a reliable Coptic calendar engine with:

- Gregorian and Coptic dates.
- Movable feasts.
- Major and minor feasts of the Lord.
- Saints' commemorations.
- Liturgical seasons.
- Fasting periods.
- Monthly and yearly calendar views.
- Daily and upcoming observance timeline.
- Upcoming feast countdowns.
- Calendar search.
- Feast and fasting notifications.
- Calendar event export.
- Explanations of seasons and feasts.

Katameros and liturgical resources:

- Daily Divine Liturgy readings.
- Vespers and Matins readings.
- Sunday readings.
- Holy Week and Pascha readings.
- Liturgical text library.
- Explanations of the Divine Liturgy.
- Liturgical responses and hymns.
- Seasonal hymn recommendations.

Synaxarium:

- Complete daily Synaxarium.
- Multilingual biographies.
- Authorized saints' icons.
- Search and category filters.
- Favorite saints.
- Shareable stories.
- Authorized audio narration.
- Related spiritual teachings.
- Commemoration reminders.

Fasting:

- Automatic daily fasting status.
- Explanations of fasting periods.
- Days remaining.
- Traditional food guidelines.
- Optional private personal commitments.
- Private fasting history.
- Reminders.
- Spiritual reflections.
- Fasting-friendly recipes.

Validate calendar algorithms against authoritative Coptic Orthodox calendars across multiple years.

Distinguish official Church fasting practices from individual commitments and pastoral exceptions.

## 10. Spiritual goals, streaks and routines

Support:

- Bible reading.
- Agpeya.
- Morning and evening prayer.
- Scripture memorization.
- Journaling.
- Fasting commitments.
- Jesus Prayer.
- Spiritual reading.
- Hymn learning.
- Acts of kindness and service.
- Custom goals.

Allow daily, weekly, selected-day and custom schedules.

Provide predefined and customizable spiritual routines.

Automatically update relevant goals when supported activities are completed.

Implement:

- Current streak.
- Longest streak.
- Weekly consistency.
- Monthly activity calendar.
- Individual activity streaks.
- User-defined daily minimum.
- Optional grace days and streak pauses.
- Meaningful milestones.
- Encouraging messages.
- Daily, weekly, monthly and yearly statistics.
- Reading and prayer history.
- Goal completion charts.
- Verse memorization statistics.
- Activity heatmaps.
- Yearly spiritual journey recap.

Prevent duplicate activity tracking during synchronization.

Do not create competitive leaderboards, spiritual rankings or guilt-inducing messages.

Measure consistency, never holiness.

## 11. Private spiritual journal

Implement:

- Private journal entries.
- Rich text editing.
- Spiritual reflection prompts.
- Bible verse attachments.
- Photo attachments.
- Mood tracking.
- Gratitude journal.
- Prayer journal.
- Personal reflections.
- Tags and categories.
- Search.
- PIN protection.
- Device-supported biometric or passkey-based unlocking where technically available.
- Journal export.
- Optional local-only storage.
- Encrypted cloud synchronization when enabled.

A journal PIN must provide meaningful cryptographic protection rather than merely hiding the interface.

Do not include journal text in analytics, notification previews, search indexes outside the user's account or AI requests by default.

Local-only journal entries must never be uploaded automatically.

## 12. Spiritual library and multimedia

Include categories for:

- Coptic Orthodox spiritual books.
- Church Fathers.
- Desert Fathers.
- Orthodox articles and teachings.
- Sermons and homilies.
- Spiritual podcasts.
- Church history.
- Orthodox apologetics.
- Sacraments.
- Beginner resources.
- Children and family resources.

Provide favorites, search, filters, reading history and authorized offline downloads.

Hymns and Tasbeha:

- Complete authorized Tasbeha resources.
- Annual hymns.
- Seasonal hymns.
- Divine Liturgy hymns.
- Coptic lyrics.
- English, French and Arabic translations.
- Coptic transliteration.
- Audio recordings.
- Synchronized lyrics where available.
- Hymn learning mode.
- Adjustable playback speed.
- Personal playlists.
- Authorized offline audio.

Create individual audio controls and a persistent global audio player with queue, playback progress and background playback where supported.

## 13. Private community

Create an invitation-based community, not an unrestricted public social media platform.

Implement:

- Friends and connections.
- Friend requests.
- Private spiritual groups.
- Church and youth groups.
- Group Bible reading plans.
- Group spiritual challenges.
- Group membership permissions.
- Group owner and moderator controls.
- Invitation management.
- Blocking and reporting.

Provide age-appropriate safeguards, especially for children and youth.

Avoid unrestricted adult-to-child contact and unnecessary public exposure of personal information.

Personal spiritual activities, journals, prayer requests, fasting history and statistics must remain private unless explicitly shared.

External sharing:

- Bible verses as text or images.
- Saints' stories.
- Spiritual quotes.
- Feast greetings.
- Reading plans.
- Optional personal milestones.
- Faith It invitation links.

Do not include a public community feed or public spiritual rankings.

## 14. AI Bible assistant

Integrate the OpenAI API through a secure server-side service.

Create a retrieval-based Orthodox knowledge system using verified and appropriately licensed sources.

The assistant must:

- Answer in English, French or Arabic.
- Explain Scripture from a Coptic Orthodox perspective.
- Provide verifiable citations.
- Distinguish Scripture, patristic teachings and explanatory commentary.
- Retrieve relevant verified sources.
- Acknowledge uncertainty.
- Avoid fabricated verses, quotations or theological references.
- Recommend consulting a priest for personal pastoral or sacramental matters.
- Never claim to replace clergy, confession or spiritual guidance.
- Have no access to private user information by default.

Provide unlimited ordinary user access without subscriptions or routine daily question quotas.

Implement reasonable anti-abuse controls, secure API handling, caching, monitoring, cost alerts and emergency spending safeguards.

Do not promise unlimited computing resources or zero operating costs.

If AI is unavailable, provide a clear message and access to conventional spiritual resources.

## 15. Authentication and profiles

Require an account before entering the main application.

Support, where feasible and securely implemented:

- Email and password.
- Google.
- Apple.
- Microsoft.
- Passwordless email authentication.
- Passkeys.
- Two-factor authentication.
- Email verification.
- Password recovery.
- Session and connected-device management.

Profile features:

- Profile picture.
- Display name.
- Optional patron saint.
- Optional home church.
- Preferred language.
- Preferred Bible translation.
- Spiritual goals.
- Dashboard customization.
- Navigation customization.
- Notification preferences.
- Profile visibility controls.

Create personalized, skippable onboarding after authentication.

Allow existing authenticated users to access authorized offline functionality.

## 16. Privacy and security

Implement privacy by design.

Requirements:

- Server-side authorization.
- Least-privilege database access.
- Strong authentication.
- Encryption in transit and at rest.
- Appropriate encryption of sensitive private data.
- Secure session handling.
- Account deletion.
- Personal data export.
- Device management.
- Friend request visibility controls.
- Block and report functionality.
- Optional anonymous or privacy-preserving analytics.
- Consent management.
- Secure file upload validation.
- Abuse prevention.
- Input validation.
- Protection against common web vulnerabilities.
- Dependency and secret scanning.

Do not sell user data or introduce advertising trackers.

Protect religious, personal and spiritual information as sensitive data.

Do not allow ordinary support or operational personnel unrestricted access to private journals or prayers.

Document the threat model, privacy architecture, encryption limitations and recovery procedures.

## 17. Offline-first PWA

Support installation on Android, iOS, iPadOS, Windows and macOS where browser capabilities permit.

Implement:

- Web app manifest.
- Installable application icons.
- Standalone display mode.
- Service worker.
- Offline navigation.
- App shortcuts.
- Deep links.
- Offline status indicator.
- Safe application updates.
- Download manager.
- Storage management.
- Native sharing where supported.
- Push notifications.
- Background audio where supported.

Offline capabilities:

- Bible reading.
- Agpeya and prayers.
- Coptic calendar.
- Downloaded Synaxarium.
- Private journal.
- Goals and streaks.
- Bookmarks and highlights.
- Verse memorization.
- Downloaded books and hymns.
- Reading plans.

Automatically download essential authorized text content when appropriate. Allow optional media and additional resources to be downloaded on demand.

Implement a secure offline mutation queue and reliable synchronization when connectivity returns.

Handle conflicting edits, duplicate submissions, deleted records, expired sessions and interrupted synchronization.

Do not cache private authenticated API responses indiscriminately.

Isolate offline data between accounts and protect it on logout.

Provide foreground synchronization fallbacks when background synchronization is unavailable.

## 18. Notifications

Provide configurable reminders for:

- Daily verse.
- Agpeya.
- Spiritual goals.
- Reading plans.
- Verse memorization.
- Feasts.
- Fasting.
- Saint commemorations.
- Group activities.
- Friend requests.
- Personal milestones.

Support quiet hours, time zones, notification categories and permission management.

Never disclose sensitive journal or prayer details in notification previews.

Respect platform-specific push notification restrictions.

## 19. Donations

Keep all spiritual functionality free.

Support optional one-time and recurring donations through a trustworthy payment provider.

Provide secure hosted payment flows, verified payment webhooks, receipts where applicable and recurring donation cancellation.

Do not store raw card information.

Do not introduce subscriptions that unlock Scripture, prayers or spiritual knowledge.

Do not describe donations as tax-deductible charitable contributions unless the appropriate legal status is established.

## 20. Spiritual content sources and Coptic Reader

Use Coptic Reader as an important reference for liturgical content, resource coverage and organization.

Official sources include:

- Coptic Orthodox Diocese of the Southern United States.
- Official Coptic Reader application.
- Recognized Coptic Orthodox dioceses and Church publications.
- Authorized Bible publishers.
- Verified patristic publications.
- Licensed audio, hymns and spiritual resources.

Investigate authorized sources for:

- Complete Orthodox biblical canon.
- Agpeya.
- Katameros.
- Synaxarium.
- Divine Liturgies of St. Basil, St. Gregory and St. Cyril.
- Holy Psalmody.
- Tasbeha.
- Difnar.
- Seasonal prayers and hymns.
- Holy Week and Pascha.
- Sacramental and liturgical texts.
- Coptic language and transliteration.

Do not copy Coptic Reader's proprietary application design, source code, protected data files or copyrighted content without permission.

Only use public or authorized APIs, datasets, downloads and other permitted integration methods.

Create a content-source registry containing:

- Source.
- Publisher or copyright holder.
- Original URL.
- Edition.
- Language.
- License.
- Permitted uses.
- Offline distribution permissions.
- Audio permissions.
- AI retrieval permissions.
- Attribution requirements.
- Verification date.
- Review status.

Do not invent missing theological content.

Where permission or source material is unavailable, implement the feature infrastructure but keep the unlicensed content unavailable and document the blocker.

## 21. No administration platform

DO NOT create:

- Admin dashboard.
- Admin website.
- Admin application.
- Admin login page.
- User-facing administration interface.

Use secure maintenance scripts, version-controlled content files, database migrations, authorized service-provider dashboards and protected operational workflows instead.

Provide manual and bulk content-import tools using validated formats such as JSON and CSV.

Support content versioning and a draft, theological review, approval and publication workflow through repository and backend processes.

Provide secure operational procedures for account management, abuse reports, content updates, notifications, donations, feature flags, backups, AI configuration and incident response.

Never expose operational tools publicly.

## 22. Implementation workflow

Develop the entire application progressively in twelve implementation phases.

Before beginning each phase:

1. Read the master project requirements.
2. Inspect the existing repository and previous implementation.
3. Review pending blockers and architectural decisions.
4. Identify dependencies and acceptance criteria.

During each phase:

1. Implement real functionality.
2. Integrate database and backend services where required.
3. Implement English, French and Arabic localization.
4. Handle loading, empty, success and error states.
5. Implement responsive and accessible interfaces.
6. Add automated tests.
7. Test the implementation.
8. Fix discovered errors.
9. Verify previous functionality remains operational.
10. Update documentation.

Do not mark a feature complete if it is only a placeholder.

Do not conceal failed tests, missing credentials, licensing issues or incomplete features.

Use feature flags for dependencies awaiting external configuration or permission.

Do not silently reduce the agreed application scope.

## 23. Required documentation

Create and maintain:

- AGENTS.md
- README.md
- PROJECT_SPEC.md
- ARCHITECTURE.md
- DESIGN_SYSTEM.md
- DATABASE.md
- CONTENT_SOURCES.md
- SECURITY.md
- PRIVACY.md
- OFFLINE_SYNC.md
- DEPLOYMENT.md
- MAINTENANCE.md
- TESTING.md
- ROADMAP.md
- PROJECT_STATUS.md
- PRODUCTION_CHECKLIST.md
- .env.example

Provide installation instructions, database setup, environment configuration, testing commands, hosting configuration, deployment steps, backup procedures and maintenance guidance.

Never include real secrets in the repository.

## 24. Definition of done

Faith It is complete only when:

- All approved features are implemented or explicitly documented as blocked by external requirements.
- Authentication works securely.
- User data is isolated correctly.
- English, French and Arabic work consistently.
- Arabic RTL layouts are fully tested.
- The application is responsive.
- Offline features are functional.
- Synchronization is reliable.
- Spiritual content is verified and appropriately licensed.
- AI answers use traceable sources.
- There are no nonfunctional placeholder buttons in released features.
- Automated tests pass.
- Accessibility and security checks are completed.
- Deployment instructions are validated.
- Production blockers are clearly documented.

Your objective is to build a trustworthy, beautiful, modern and accessible Coptic Orthodox spiritual application.

Preserve the complete project vision throughout all development phases.

Begin by inspecting the repository, recording these instructions in the project specification and establishing the implementation roadmap. Do not attempt to implement all twelve phases at once.