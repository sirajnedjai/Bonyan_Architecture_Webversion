# BONYAN Web Platform

Production-oriented frontend starter for BONYAN, a digital platform connecting clients with engineering offices and independent engineers.

## Tech Stack

- React
- Vite
- TypeScript
- React Router
- Tailwind CSS

## Project Structure

```text
src/
├── assets/           Static visual assets
├── components/       Reusable UI, common, and layout components
├── config/           App-level configuration and navigation
├── constants/        Route and shared constants
├── context/          Authentication and theme providers
├── data/             Placeholder marketing and landing-page content
├── features/         Feature-based modules for core business domains
├── hooks/            Reusable hooks
├── layouts/          Public, auth, and dashboard shells
├── lib/              Lightweight browser utilities
├── pages/            Route-level page components
├── styles/           Global Tailwind styles
├── types/            Shared TypeScript types
└── utils/            Generic helpers
```

## Folder Responsibilities

- `src/features/auth`: Authentication structure prepared for Laravel-backed login flows.
- `src/features/client`: Client-facing domain placeholders.
- `src/features/office`: Engineering office domain placeholders.
- `src/features/engineer`: Independent engineer domain placeholders.
- `src/features/projects`: Project lifecycle placeholders.
- `src/features/quotations`: Quotation workflow placeholders.
- `src/features/execution`: Future execution request placeholders.
- `src/features/chat`: Messaging placeholders.
- `src/features/reviews`: Review placeholders.
- `src/features/notifications`: Notification placeholders.
- `src/features/dashboard`: Dashboard placeholders and exports.

## Installation

```bash
npm install
```

## Run Development Server

```bash
npm run dev
```

## Build

```bash
npm run build
```

## Future Laravel Integration

- Keep this frontend as a standalone React application during early product validation.
- Laravel can later serve the app shell, route protected pages, or progressively migrate screens into Blade as needed.
- Authentication context is intentionally local and mock-ready so it can be replaced by Laravel session authentication later.
- No REST client, Axios layer, or external backend SDK has been added.
- MySQL remains local through XAMPP, with Laravel intended to own database access and business logic.

## Notes

- Tailwind is configured with BONYAN brand colors and dark mode support.
- Routing already includes public, auth, and dashboard sections.
- Shared components are designed to scale as the product grows.
