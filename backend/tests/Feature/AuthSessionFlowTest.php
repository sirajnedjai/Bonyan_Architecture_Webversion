<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthSessionFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_csrf_endpoint_returns_a_json_token(): void
    {
        $this->getJson('/api/csrf-token')
            ->assertOk()
            ->assertJsonStructure(['token']);
    }

    public function test_valid_login_persists_the_session_until_logout(): void
    {
        $user = User::factory()->create([
            'role' => UserRole::Client,
            'password' => Hash::make('test-only-password'),
        ]);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'test-only-password',
        ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('user.id', (string) $user->id);

        $this->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('user.id', (string) $user->id)
            ->assertJsonPath('user.role', 'client');

        // A second request proves that the session cookie remains authenticated.
        $this->getJson('/api/me')->assertOk();

        $this->postJson('/api/logout')->assertOk();

        $this->getJson('/api/me')->assertUnauthorized();
    }

    public function test_active_admin_can_login_and_read_me(): void
    {
        $admin = User::factory()->create([
            'role' => UserRole::Admin,
            'is_active' => true,
            'password' => Hash::make('test-only-password'),
        ]);

        $this->postJson('/api/login', ['email' => $admin->email, 'password' => 'test-only-password'])
            ->assertOk()
            ->assertJsonPath('user.role', 'admin');

        $this->getJson('/api/me')->assertOk()->assertJsonPath('user.id', (string) $admin->id);
    }

    public function test_invalid_login_is_rejected_and_does_not_authenticate_a_session(): void
    {
        $user = User::factory()->create([
            'role' => UserRole::Client,
            'password' => Hash::make('test-only-password'),
        ]);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'not-the-test-password',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');

        $this->getJson('/api/me')->assertUnauthorized();
    }

    public function test_api_login_returns_json_instead_of_redirecting_when_a_session_exists(): void
    {
        $user = User::factory()->create([
            'role' => UserRole::Client,
            'password' => Hash::make('test-only-password'),
        ]);

        $this->actingAs($user)
            ->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'test-only-password',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('user.id', (string) $user->id)
            ->assertHeaderMissing('location');
    }
}
