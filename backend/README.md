# BONYAN Backend

Scalable Laravel backend foundation for BONYAN, designed to pair with the React frontend already scaffolded at the repository root.

## Laravel Version

As of **July 17, 2026**, the latest stable Laravel major release is **Laravel 13.x**, based on the official Laravel documentation and Packagist package pages:

- https://laravel.com/docs/13.x/releases
- https://packagist.org/packages/laravel/laravel

## Folder Structure

```text
backend/
├── app/
│   ├── Actions/        Use-case orchestration classes
│   ├── DTOs/           Typed transfer objects for requests and services
│   ├── Enums/          Domain enums and status values
│   ├── Events/         Domain events
│   ├── Exceptions/     Custom application exceptions
│   ├── Helpers/        Global helper functions
│   ├── Http/
│   │   ├── Controllers/ Thin controllers only
│   │   ├── Middleware/  Access and request middleware
│   │   ├── Requests/    Form request validation
│   │   └── Resources/   API / response transformers
│   ├── Jobs/           Queue-ready background jobs
│   ├── Listeners/      Event listeners
│   ├── Mail/           Outgoing mail classes
│   ├── Models/         Eloquent domain models
│   ├── Notifications/  Notification classes
│   ├── Observers/      Model observers
│   ├── Policies/       Authorization policies
│   ├── Providers/      Service providers and container bindings
│   ├── Repositories/   Data access wrappers
│   ├── Rules/          Custom validation rules
│   ├── Services/       Business-service layer
│   └── Traits/         Reusable model/service traits
├── bootstrap/         Laravel application bootstrap
├── config/            Focused app, auth, DB, mail, queue config
├── database/
│   ├── factories/     Model factories
│   ├── migrations/    Schema foundation
│   └── seeders/       Initial seeders
├── public/            Laravel public entrypoint
└── routes/            Web, auth, console, and API route files
```

## Layer Responsibilities

- `Actions`: orchestrate write-side use cases without bloating controllers.
- `Services`: hold future business logic and cross-model coordination.
- `Repositories`: isolate repeated query logic.
- `DTOs`: keep service input predictable and typed.
- `Policies`: centralize authorization rules.
- `Events`, `Listeners`, `Jobs`, `Notifications`: prepare async and event-driven workflows.

## MySQL Configuration for XAMPP

1. Start **Apache** and **MySQL** from XAMPP.
2. Create a database named `bonyan` in phpMyAdmin or MySQL CLI.
3. Copy `backend/.env.example` to `backend/.env`.
4. Confirm these values:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=bonyan
DB_USERNAME=root
DB_PASSWORD=
```

## Install and Run

```bash
cd backend
composer install
php artisan key:generate
php artisan migrate
php artisan db:seed
php artisan serve
```

## Migrations

Run:

```bash
php artisan migrate
```

Rollback:

```bash
php artisan migrate:rollback
```

## Seeders

Run:

```bash
php artisan db:seed
```

Outside production, `db:seed` includes local/demo data. In production it seeds only the category catalog; it does not create local Admin or demo accounts.

## Production Admin Bootstrap

After configuring the production environment and running migrations, an authorized server operator must create the first Admin interactively:

```bash
php artisan bonyan:create-admin
```

Enter the operator-selected name, email, and password when prompted. Password input is hidden. Verify that the Admin can log in before go-live; do not use the local/demo Admin seeder in production.

## Frontend Integration Direction

- The React app remains at the repository root.
- Laravel is prepared to own authentication, policies, data access, events, notifications, and queues.
- Routes are session-auth oriented so the frontend can later integrate with Laravel web routes, Blade rendering, or a controlled hybrid architecture.
- No business endpoints or API implementation details are locked in yet.
