# BONYAN Platform Redesign Audit

## Architecture found

- **Frontend:** React 18, TypeScript, Vite, React Router, Tailwind and Lucide icons.
- **Backend:** Laravel 13 with normal Laravel database-session authentication. The SPA uses Vite's `/api` proxy, a JSON CSRF-token endpoint, and cookie credentials; it is not a Sanctum/JWT implementation.
- **Database:** MySQL `bonyan_db`, with existing users, client, engineering-office, independent-engineer, engineer, request, quotation, contract, project, attachment, conversation, message, invoice and payment records.
- **Global roles:** `admin`, `client`, `office`, and `engineer`. The current schema distinguishes independent engineers and Office-associated engineers by profile/membership, not by separate global role strings.

## Foundation state

- The historic blank `APP_KEY` CSRF failure was repaired. `/api/csrf-token` now returns JSON and the frontend does not parse arbitrary HTML as JSON.
- Registration creates an Office profile in a transaction for the `office` role. A real local Office registration and Office Calendar write/read have been verified.
- Office APIs use authenticated ownership; an attempted cross-Office Calendar deletion returned `404`.

## Design references

Recursive discovery found **103** supported reference assets: 15 canonical Office screens, 19 Office/marketplace variants, 20 engineer screens, 23 client images, and 26 administrator PDFs. They are retained unchanged. The Office-specific mapping is maintained in `office-workspace-design-coverage.md`; this redesign must extend that same inventory to the other actor variants before any actor is reported complete.

## Known constraints

- PHPUnit now runs only against SQLite `:memory:` through `phpunit.xml`; `tests/TestCase.php` throws unless `APP_ENV=testing`, `DB_CONNECTION=sqlite`, and `DB_DATABASE=:memory:`. The existing foundational feature test passes under this guard.
- No support-ticket schema, platform-level audit schema, independent-engineer proposal extensions, or client-specific document workspace exists yet. These require additive migrations and role-scoped APIs.
