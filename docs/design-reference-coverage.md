# Design Reference Coverage

All 103 supported images/PDFs were recursively inventoried by path. The canonical Office set is mapped at page level in `office-workspace-design-coverage.md` and the remaining sets are classified as Client, Administrator, Independent/Office Engineer, Public, Authentication, or marketplace variants based on their directory and screenshot content.

| Reference root | Count/category | Product ownership |
| --- | --- | --- |
| `stitch bonyan office design` | 15 canonical screens | Office Admin Workspace |
| `stitch_bonyan_engineer_workspace` | 16 engineer screens | Office/Independent Engineer patterns |
| `stitch_bonyan_engineering_saas_platform` | marketplace, public, auth and role variants | Platform-wide patterns |
| `client` | 23 screenshots | Client Workspace patterns |
| `admindesign` | 11 PDFs | Platform Admin patterns |

Reference values are not production data. Names, revenue, ratings, counts and messages must always be replaced with persisted records or an explicit empty state.

## Office Engineer workspace mapping

| Exact reference filename | Office Engineer route |
| --- | --- |
| `stitch_bonyan_engineer_workspace/1._dashboard/screen.png`, `1._dashboard/code.html` | `/engineer/office/dashboard` |
| `stitch_bonyan_engineer_workspace/2._my_projects/screen.png`, `2._my_projects/code.html` | `/engineer/office/projects` and `/engineer/office/projects/:id` |
| `stitch_bonyan_engineer_workspace/3._tasks/screen.png`, `3._tasks/code.html` | `/engineer/office/tasks` and `/engineer/office/tasks/:id` |
| `stitch_bonyan_engineer_workspace/5._profile/screen.png`, `5._profile/code.html` | `/engineer/office/profile` |
| `stitch_bonyan_engineer_workspace/7._documents/screen.png`, `7._documents/code.html` | `/engineer/office/documents` and `/engineer/office/documents/:id` |
| `stitch_bonyan_engineer_workspace/8._calendar/screen.png`, `8._calendar/code.html` | `/engineer/office/calendar` |
| `stitch_bonyan_engineer_workspace/9._messages/screen.png`, `9._messages/code.html` | `/engineer/office/messages` and `/engineer/office/messages/:conversationId` |
| `stitch_bonyan_engineer_workspace/10._notification_center/screen.png`, `10._notification_center/code.html` | `/engineer/office/notifications` |
| `stitch_bonyan_engineer_workspace/13._office_information/screen.png`, `13._office_information/code.html` | membership information on `/engineer/office/profile` |
| `stitch_bonyan_engineer_workspace/14._settings_security/screen.png`, `14._settings_security/code.html` | `/engineer/office/settings` and `/engineer/office/security` |

The remaining engineer-reference files (`4._portfolio`, `6._skills_certifications`, `11._performance_dashboard`, `12._client_management`, `15._support_help_center`, and `16._ticket_detail_view`) were inspected and are out of scope for this Office Engineer route tree or represented through permitted project/client/task context rather than unrestricted management screens.

Completion review reconfirmed that mapped screens use the persistent BONYAN navy navigation and amber actions, responsive cards/lists/forms, and scoped API-backed states. No reference was mapped to a raw entity inspector, public marketplace view, Office Admin capability, or invented data source.

## Independent Engineer workspace mapping

`stitch_bonyan_engineer_workspace/1._dashboard/{screen.png,code.html}` maps to `/engineer/independent/dashboard`; `2._my_projects` to `/projects`; `3._tasks` to project task context; `4._portfolio` to `/portfolio`; `5._profile` and `6._skills_certifications` to `/profile`; `7._documents` to `/documents`; `8._calendar` to `/calendar`; `9._messages` to `/messages`; `10._notification_center` to `/notifications`; `11._performance_dashboard` to `/analytics`; `12._client_management` to `/clients`; `14._settings_security` to `/settings` and `/security`. Each listed directory’s `screen.png` and `code.html` was inspected. Verification and proposal routes use the matching profile/verification and active-bid patterns in `stitch_bonyan_engineering_saas_platform`.
