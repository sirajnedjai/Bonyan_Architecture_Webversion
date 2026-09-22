# BONYAN Office Workspace Design Coverage

The canonical Office visual references are in `design-reference/stitch bonyan office design`. Screenshot labels and business values are presentation-only; BONYAN implementation uses database values or empty states.

| Reference file | Page | Route | Current status | Backend dependency |
| --- | --- | --- | --- | --- |
| `bonyan_office_dashboard/office dashboard.png` | Office Dashboard | `/office/dashboard` | Partial: live dashboard API and layout exist | Office, projects, invoices, messages |
| `bonyan_office_profile/office profile.png` | Office Profile | `/office/profile` | Partial: live profile and CSRF-protected server update exist; portfolio/logo storage workflow pending | EngineeringOffice, attachments, projects |
| `bonyan_engineers_team/engineers team.png` | Team Management | `/office/engineers` | Partial: secured searchable card listing exists; invitation/create/detail/update/deactivate pending | Engineer |
| `bonyan_projects_management/projects managment.png` | Projects Management | `/office/projects` | Partial: secured live listing exists; kanban/detail workflows pending | Project, Contract, Quotation |
| `bonyan_project_requests/project request.png` | Project Requests | `/office/project-requests` | Partial: secured live listing exists; review/proposal workflow pending | ProjectRequest, Quotation |
| `bonyan_submit_proposal/submit proposal.png` | Proposal Submission | `/office/project-requests/:id/proposal` | Implemented: Office-scoped draft/submit persistence and team allocation | Quotation, `quotation_engineer` |
| `bonyan_calendar/calendar.png` | Calendar | `/office/calendar` | Implemented: persisted events with create/list/delete and Office project isolation | `office_calendar_events` |
| `bonyan_messages/screen.png` | Messages | `/office/messages` | Implemented: authenticated conversation list, thread retrieval, read marking and message persistence | Conversation, Message |
| `bonyan_documents/document.png` | Documents | `/office/documents` | Implemented: private upload/list/download/archive/delete with Office authorization | `office_documents` |
| `bonyan_financial_overview/financial overview.png` | Financial Overview | `/office/financial` | Partial: secured live summary/listing and table exist; payment status, charts and export pending | Invoice, Contract, Payment |
| `bonyan_analytics_dashboard/analytics.png` | Analytics | `/office/analytics` | Implemented: real project, engineer and Office rating metrics | Project, Engineer, Invoice, Review |
| `bonyan_team_roles_permissions/team role permessions.png` | Team Roles | `/office/team-roles` | Implemented: persisted internal roles and constrained Office-module permissions | `office_team_roles`, `office_team_role_user` |
| `bonyan_security_access/security access.png` | Security & Access | `/office/security` | Implemented: password change, active-session revocation and Office audit events; no fake 2FA | Sessions, `office_security_events` |
| `bonyan_office_settings/office setting.png` | Office Settings | `/office/settings` | Implemented: persisted locale, timezone, date format and currency preferences | `office_settings` |
| `bonyan_active_bids_proposals/screen.png` | Active Bids & Proposals | `/office/project-requests` | Missing | Quotation |

## Other reference sets

`design-reference/client`, `design-reference/admindesign`, `design-reference/stitch_bonyan_engineer_workspace`, and `design-reference/stitch_bonyan_engineering_saas_platform` contain client, administrator, engineer, public, authentication, and duplicate Office inspiration screens. They were classified during recursive discovery and are not treated as replacement source files for the Office workspace. Their Office-labelled variants are used only to resolve responsive/layout differences against the canonical Office set above.

## Architecture constraints discovered

- The current role name is `office`; `engineering_offices.user_id` is the existing owner relationship.
- Office-scoped APIs use the authenticated user and never accept a frontend office ID.
- Projects are associated with an office through accepted office quotations/contracts, not a direct `office_id` column.
- Calendar events, Office-internal roles/permissions, security events, Office preferences, documents and proposal-team allocation now use additive, Office-owned tables. Invitation onboarding remains outside the current schema.
