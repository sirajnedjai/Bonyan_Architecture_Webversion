# BONYAN Route and Page Matrix

| Actor | Existing role/profile discriminator | Workspace state | Backend enforcement |
| --- | --- | --- | --- |
| Visitor | unauthenticated | Public marketing and directory routes exist; directory data is incomplete | public APIs/pages only |
| Client | `users.role=client`, `clients.user_id` | Protected Client dashboard, project list/create, marketplace, contracts, financial, support and settings routes are present; detail/document/message/security workflows remain incomplete | `auth` + `role:client` + Client ownership checks |
| Office Admin | `users.role=office`, `engineering_offices.user_id` | Office workspace routes and persisted APIs implemented incrementally | `auth` + `role:office` + Office ownership checks |
| Office Engineer | `users.role=engineer` + resolver returns `EngineerWorkspace::OFFICE` + active `engineers.engineering_office_id` profile | Dedicated `/engineer/office/*` dashboard, projects, tasks, calendar, messages, documents, notifications, profile, security and personal settings routes | `auth` + `role:engineer` + `OfficeEngineerAccess` membership, project-assignment and internal-permission checks |
| Independent Engineer | `users.role=engineer` + resolver returns `EngineerWorkspace::INDEPENDENT` + active independent profile | Dedicated `/engineer/independent/*` routes for professional profile, verification, portfolio, requests, proposals, projects, clients, calendar, messages, contracts, financial data, analytics, notifications, security and settings | `auth` + `role:engineer` + `IndependentEngineerAccess` ownership and verified-business-action checks |
| Super Admin | `users.role=admin` | No dedicated protected admin route tree | requires `role:admin` routes and audit controls |

No new global role is introduced by the redesign: Office Engineer vs Independent Engineer must be derived from existing profile records, avoiding duplicate identity systems.

Office Engineer API route-model binding is explicitly exercised for direct URL navigation to project, task, message, document, milestone and notification identifiers. Foreign IDs return the established not-found response rather than crossing Office boundaries.
