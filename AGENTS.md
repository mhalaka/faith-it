# Faith It repository instructions

## Before every development task

1. Read [PROJECT_SPEC.md](PROJECT_SPEC.md) for the full requirements, [ROADMAP.md](ROADMAP.md) for the phase and its acceptance criteria, and [PROJECT_STATUS.md](PROJECT_STATUS.md) for current progress, decisions and blockers.
2. Inspect the relevant repository files, existing behavior and Git state. Preserve existing history, necessary configuration and unrelated work. Avoid destructive changes without the user's authorization.
3. Identify the phase and scope authorized by the current user request. Check its dependencies and acceptance criteria before making changes. Work progressively through the roadmap and surface changes to the agreed scope.

The initial repository setup is documentation only. Begin application work when the user authorizes an implementation task. Treat the master specification as the requirements baseline. The roadmap records the implementation order, and the status checklist records what has been verified and what remains open.

## Development rules

- Build working vertical slices with server and database integration where required. Use a modular, typed architecture, reusable components, versioned migrations and secure configuration. Evaluate stack choices against the specification and record major decisions and trade-offs.
- Build responsive, accessible interfaces for mobile, tablet and desktop. Localize shipped features in English, French and Arabic, check Arabic RTL, and support Coptic text where applicable. Handle loading, empty, success, error and offline states as appropriate.
- Require an account for the main application. Enforce authorization on the server and isolation in the database, search, device storage and synchronization. Keep credentials server-side and real secrets out of Git. Protect sensitive spiritual and personal data across logs, analytics, notifications, AI and support workflows.
- Use verified Coptic Orthodox sources and keep provenance, edition, permissions and attribution in the content registry. Check display, offline, audio, sharing and AI permissions separately. Keep unlicensed content unavailable and document the dependency. Use Coptic Reader as a reference within the permissions in the specification.
- Keep spiritual functionality free and ad-free. Donations are optional. Keep the community invitation-based and spiritual activity private by default. Follow the specification's application and operational boundaries, including the prohibition on an administration website, dashboard, application or login page.
- Use feature flags for dependencies awaiting external configuration or permission. Record the condition for enabling each affected feature, and avoid offering incomplete controls in released features.

## Verification and documentation

- Add and run automated tests appropriate to the phase. Verify the affected user flows and earlier behavior, including privacy, accessibility, localization and offline behavior where applicable. Fix regressions and report failed checks or gaps in verification.
- Maintain the documents required by PROJECT_SPEC.md as their subject areas are implemented. Update PROJECT_STATUS.md with verified work, outstanding items, blockers and material decisions. Mark a feature complete only when it works and the relevant acceptance criteria have been verified.
- Before release, apply the definition of done in PROJECT_SPEC.md and record the outcomes and remaining external blockers in the production checklist.
