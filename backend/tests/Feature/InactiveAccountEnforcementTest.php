<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Http\Controllers\Api\AdminUserController;
use App\Models\Client;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class InactiveAccountEnforcementTest extends TestCase
{
    use RefreshDatabase;

    public function test_suspended_existing_sessions_cannot_access_any_workspace(): void
    {
        $client = Client::factory()->create();
        $office = EngineeringOffice::factory()->create();
        $independent = IndependentEngineer::factory()->create(['status' => 'active']);
        $member = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $member->id, 'engineering_office_id' => $office->id, 'full_name' => $member->name, 'status' => 'active']);
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        foreach ([[$client->user, '/api/client/dashboard'], [$office->user, '/api/office/dashboard'], [$independent->user, '/api/engineer/independent/dashboard'], [$member, '/api/engineer/office/dashboard'], [$admin, '/api/admin/dashboard']] as [$user, $url]) {
            $user->update(['password' => Hash::make('Password123'), 'is_active' => true]);
            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'Password123'])->assertOk();
            $this->getJson($url)->assertOk();
            if ($user->role === UserRole::Admin) $user->update(['is_active' => false]);
            else app(AdminUserController::class)->deactivate(Request::create('/', 'PATCH'), $user);
            Auth::forgetGuards();
            $this->getJson($url)->assertForbidden();
            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'Password123'])->assertUnprocessable();
            $user->update(['is_active' => true]);
            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'Password123'])->assertOk();
            $this->postJson('/api/logout')->assertOk();
        }
    }

    public function test_suspended_users_are_blocked_before_sensitive_role_routes(): void
    {
        $client = Client::factory()->create();
        $office = EngineeringOffice::factory()->create();
        $independent = IndependentEngineer::factory()->create(['status' => 'active']);
        $member = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $member->id, 'engineering_office_id' => $office->id, 'full_name' => $member->name, 'status' => 'active']);
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        foreach ([
            [$client->user, ['/api/client/projects/1', '/api/client/financial', '/api/client/documents/1/download', '/api/client/messages', '/api/client/notifications']],
            [$office->user, ['/api/office/projects/1', '/api/office/financial', '/api/office/documents/1/download', '/api/office/messages', '/api/office/notifications']],
            [$independent->user, ['/api/engineer/independent/projects/1', '/api/engineer/independent/financial', '/api/engineer/independent/documents/1/download', '/api/engineer/independent/messages', '/api/engineer/independent/notifications']],
            [$member, ['/api/engineer/office/projects/1', '/api/engineer/office/documents/1/download', '/api/engineer/office/messages', '/api/engineer/office/notifications']],
            [$admin, ['/api/admin/dashboard', '/api/admin/users', '/api/admin/verifications']],
        ] as [$user, $paths]) {
            $user->update(['is_active' => false]);
            foreach ($paths as $path) {
                $response = $this->actingAs($user)->getJson($path);
                $this->assertContains($response->status(), [403, 404], $path);
            }
        }
    }
}
