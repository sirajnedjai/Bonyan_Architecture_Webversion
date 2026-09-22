<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Client;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::factory()->create(['role' => UserRole::Admin, 'password' => Hash::make('CurrentPassword123!')]);
    }

    public function test_admin_dashboard_returns_safe_integer_counters(): void
    {
        $admin = $this->admin();
        Client::factory()->count(2)->create();
        EngineeringOffice::factory()->create();
        $engineer = User::factory()->create(['role' => UserRole::Engineer]);
        IndependentEngineer::factory()->create(['user_id' => $engineer->id, 'verification_status' => 'submitted']);

        $this->actingAs($admin)->getJson('/api/admin/dashboard')->assertOk()
            ->assertJsonPath('pending_verifications', 1)->assertJsonPath('clients', 2)->assertJsonPath('offices', 1)->assertJsonPath('engineers', 1)
            ->assertJsonMissing(['users' => [], 'verifications' => []]);
    }

    public function test_admin_profile_is_safe_and_only_allows_supported_fields(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin)->getJson('/api/admin/profile')->assertOk()
            ->assertJsonPath('profile.email', $admin->email)
            ->assertJsonMissing(['id' => $admin->id, 'role' => 'admin', 'password' => $admin->password]);
        $this->actingAs($admin)->putJson('/api/admin/profile', ['name' => 'Updated Admin', 'phone' => '123', 'role' => 'client'])
            ->assertOk()->assertJsonPath('profile.name', 'Updated Admin');
        $admin->refresh();
        $this->assertSame(UserRole::Admin, $admin->role);
        $this->assertSame('123', $admin->phone);
    }

    public function test_admin_security_returns_safe_sessions_and_updates_password(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin)->getJson('/api/admin/security')->assertOk()
            ->assertJsonStructure(['sessions'])
            ->assertJsonMissingPath('sessions.0.session_id')
            ->assertJsonMissingPath('sessions.0.user_id')
            ->assertJsonMissingPath('sessions.0.payload');
        $this->actingAs($admin)->putJson('/api/admin/security/password', ['current_password' => 'CurrentPassword123!', 'password' => 'NewPassword123!', 'password_confirmation' => 'NewPassword123!'])->assertOk();
        $this->assertTrue(Hash::check('NewPassword123!', $admin->fresh()->password));
    }

    public function test_non_admins_are_blocked_from_admin_workspace_apis(): void
    {
        foreach ([UserRole::Client, UserRole::Office, UserRole::Engineer] as $role) {
            $user = User::factory()->create(['role' => $role]);
            $this->actingAs($user)->getJson('/api/admin/dashboard')->assertForbidden();
            $this->actingAs($user)->getJson('/api/admin/profile')->assertForbidden();
            $this->actingAs($user)->getJson('/api/admin/security')->assertForbidden();
        }
    }
}
