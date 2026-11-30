# BONYAN Web V1.0.0-RC1 — draft release notes

**Status: not released; development-freeze decision pending.** This is a proposed candidate name, not a claim of production readiness. No commit, tag or release has been created.

The current checkout contains public professional discovery and role-specific client, office, affiliated-engineer, independent-engineer and administrator workspaces. Recent stabilization connected account recovery, made reset outcomes accurate, revoked database sessions on reset, and centralized inactive-account checks. It added regression tests for these changes. Payments remain offline and are recorded internally where supported.

Isolated verification covered the backend and frontend suites, MariaDB migrations and selected concurrency cases, account recovery, suspension and several browser and API workflows. See [WEB_V1_FREEZE_CHECKLIST.md](WEB_V1_FREEZE_CHECKLIST.md) and [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) for the boundaries of that evidence. A synthetic account and reset request were inadvertently created in the development database during an earlier test; the incident and proposed cleanup are documented in the limitations and remain unresolved pending founder approval.

No new production migration was introduced in the stabilization changes. Five pre-existing untracked migrations must be reviewed and included if approved as part of the candidate; do not run migrations against an existing database until its state, backups and deployment plan are verified.

The targeted blocker review verified additional cross-office and cross-client denials, downloads of existing documents after suspension, and browser message, invitation, document and offline-payment interactions in a guarded isolated environment. A reviewed release revision and the conditionally authorized incident cleanup remain open.

The focused checks exercised an actual browser PDF download, denial of that existing document after suspension, and a synthetic offline payment persisted through the browser. Existing-document denial was also verified for suspended client and office-affiliated engineer sessions. A conversation was seeded for messaging tests; conversation creation and milestone editing were not established as available UI flows.

Founder-authorized closure adds an administrator support inbox, ticket detail, replies and status/closure actions using the existing support records. The connected browser workflow verified client creation, administrator reply and closure, and client visibility. Ticket creation now returns the persisted default status. Vite scripts explicitly select the TypeScript configuration; confirmed runtime and generated files have been removed from the future Git tree without deleting local copies.
