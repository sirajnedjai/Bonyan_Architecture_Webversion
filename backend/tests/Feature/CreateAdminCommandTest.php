<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Console\Command;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CreateAdminCommandTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'SecureAdmin123';

    private function command(string $name = 'Platform Admin', string $email = 'admin@example.test', string $password = self::PASSWORD): \Illuminate\Testing\PendingCommand
    {
        return $this->artisan('bonyan:create-admin')
            ->expectsQuestion('Admin name', $name)
            ->expectsQuestion('Admin email', $email)
            ->expectsQuestion('Admin password', $password)
            ->expectsQuestion('Confirm admin password', $password);
    }

    public function test_command_creates_a_verified_admin_with_a_hashed_password_that_can_log_in(): void
    {
        $this->command()
            ->expectsOutput('Admin account created successfully for admin@example.test')
            ->doesntExpectOutput(self::PASSWORD)
            ->assertExitCode(Command::SUCCESS);

        $admin = User::query()->where('email', 'admin@example.test')->firstOrFail();
        $this->assertSame(UserRole::Admin, $admin->role);
        $this->assertTrue(Hash::check(self::PASSWORD, $admin->password));
        $this->assertNotSame(self::PASSWORD, $admin->password);
        $this->assertNotNull($admin->email_verified_at);

        $this->postJson('/api/login', ['email' => $admin->email, 'password' => self::PASSWORD])
            ->assertOk()
            ->assertJsonPath('user.role', UserRole::Admin->value);
    }

    public function test_invalid_email_and_weak_password_are_rejected(): void
    {
        $this->command(email: 'not-an-email')
            ->expectsOutputToContain('valid email address')
            ->assertExitCode(Command::FAILURE);

        $this->command(email: 'weak@example.test', password: 'weak')
            ->expectsOutputToContain('at least 8 characters')
            ->assertExitCode(Command::FAILURE);
    }

    public function test_existing_users_are_never_converted_or_overwritten(): void
    {
        foreach ([UserRole::Client, UserRole::Office, UserRole::Engineer] as $role) {
            $email = $role->value.'@example.test';
            $user = User::factory()->create(['email' => $email, 'role' => $role, 'password' => Hash::make('ExistingUser123')]);

            $this->command(email: $email)
                ->expectsOutputToContain('email has already been taken')
                ->assertExitCode(Command::FAILURE);

            $user->refresh();
            $this->assertSame($role, $user->role);
            $this->assertTrue(Hash::check('ExistingUser123', $user->password));
        }
    }

    public function test_creating_an_additional_admin_requires_explicit_confirmation(): void
    {
        User::factory()->create(['role' => UserRole::Admin]);

        $this->command(email: 'second-admin@example.test')
            ->expectsConfirmation('An Admin account already exists. Create another Admin?', 'no')
            ->expectsOutput('Admin account creation cancelled.')
            ->assertExitCode(Command::FAILURE);

        $this->assertDatabaseMissing('users', ['email' => 'second-admin@example.test']);
    }

    public function test_production_creation_requires_operator_confirmation(): void
    {
        app()->detectEnvironment(fn () => 'production');

        try {
            $this->command(email: 'production-admin@example.test')
                ->expectsConfirmation('Create this Admin account in production?', 'no')
                ->expectsOutput('Admin account creation cancelled.')
                ->assertExitCode(Command::FAILURE);

            $this->assertDatabaseMissing('users', ['email' => 'production-admin@example.test']);
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }
    }

    public function test_admin_seeder_does_not_create_a_local_admin_in_production(): void
    {
        app()->detectEnvironment(fn () => 'production');

        try {
            app(AdminUserSeeder::class)->run();
            $this->assertDatabaseCount('users', 0);
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }
    }

    public function test_production_database_seeding_does_not_create_demo_or_admin_users(): void
    {
        app()->detectEnvironment(fn () => 'production');

        try {
            app(DatabaseSeeder::class)->run();
            $this->assertDatabaseCount('users', 0);
        } finally {
            app()->detectEnvironment(fn () => 'testing');
        }
    }
}
