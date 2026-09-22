# Platform Redesign Progress

## Completed foundation

- [x] CSRF/session authentication repair and safe JSON error handling.
- [x] Registration persistence for Office accounts.
- [x] Office-scoped workspace layout and dashboard/profile/engineer/project/request/client/financial views.
- [x] Persisted Office Calendar, Documents, proposals, internal roles, settings, security events and messages.
- [x] Database-level migration status and authenticated cross-Office isolation checks.
- [x] Isolated SQLite in-memory PHPUnit configuration with a fail-fast database safety guard.
- [x] Central backend Office-vs-Independent Engineer workspace resolver and centralized frontend dashboard route resolution.
- [x] Client workspace foundation: protected layout/routes, persisted project creation, request/proposal/contract/invoice discovery APIs, marketplace discovery, support tickets and client preferences.

## Remaining platform work

- [ ] Client document/message/security screens and full request/proposal detail workflows.
- [ ] Distinct Office Engineer workspace and project assignment authorization.
- [ ] Distinct Independent Engineer workspace and verification/portfolio/proposal flows.
- [ ] Protected Admin workspace, moderation, support and platform audit controls.
- [ ] Responsive mobile drawer normalization and full accessibility pass across all legacy pages.
- [ ] Role/isolation feature suite beyond the foundational database test.
# Office Engineer workspace — implemented

The Office Engineer workspace now uses the existing engineer workspace resolver and active engineer profile, never a new global role. Its protected API and route tree scope projects, tasks, milestones, events, files, conversations and notifications to the authenticated engineer's Office membership, assignments and internal permissions. Additive task, milestone, activity, assignment and personal-setting persistence tables support the workspace; Office Admin capabilities remain outside this navigation and API surface.

Completion hardening added isolated two-Office feature fixtures and persistence checks for task, progress, milestone, message, notification, document, profile, password and settings mutations. Project progress is now persisted alongside an actor-attributed activity entry, task transitions are validated, and document storage internals are hidden from API payloads.

# Independent Engineer workspace — implemented

Independent engineers use `EngineerWorkspaceResolver` rather than a new role. The new dedicated API and React route tree scopes professional profile, portfolio, verification submission, proposals, accepted-proposal projects, connected clients, calendar, conversations, contracts, invoices, notifications, security and settings to the authenticated independent profile. Verification controls business actions such as proposal submission and project progress updates.

Final independent hardening added regression coverage for proposer polymorphic identity persistence, accepted-proposal project access, persisted progress activity, contract and invoice ownership, document metadata isolation, and revenue analytics. Invoice creation derives contract ownership from the authenticated independent engineer and prevents duplicate invoices per contract.
