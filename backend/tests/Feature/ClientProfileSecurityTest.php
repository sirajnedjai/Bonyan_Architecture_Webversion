<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Client;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ClientProfileSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_profile_only_updates_whitelisted_client_fields(): void
    {
        $client = Client::factory()->create();
        $this->actingAs($client->user)->putJson('/api/client/profile', ['name' => 'Updated Client', 'phone' => '123', 'role' => 'admin', 'status' => 'suspended'])->assertOk()->assertJsonPath('profile.account.name', 'Updated Client');
        $client->user->refresh();
        $this->assertSame(UserRole::Client, $client->user->role);
    }

    public function test_profile_uses_a_safe_explicit_dto(): void
    {
        $client = Client::factory()->create();
        $this->actingAs($client->user)->getJson('/api/client/profile')
            ->assertOk()
            ->assertJsonPath('profile.account.name', $client->user->name)
            ->assertJsonMissing(['avatar_path' => $client->user->avatar_path, 'user_id' => $client->user_id])
            ->assertJsonMissingPath('user')
            ->assertJsonMissingPath('client');
    }

    public function test_email_change_and_password_validation_are_protected(): void
    {
        $client = Client::factory()->create();
        $user = $client->user;
        User::factory()->create(['email' => 'taken@example.test']);
        $this->actingAs($user)->putJson('/api/client/profile/email', ['email' => 'taken@example.test', 'current_password' => 'wrong'])->assertUnprocessable();
        $this->actingAs($user)->putJson('/api/client/profile/email', ['email' => 'taken@example.test', 'current_password' => 'Password123'])->assertUnprocessable();
        $this->actingAs($user)->putJson('/api/client/profile/email', ['email' => 'new@example.test', 'current_password' => 'Password123'])->assertOk()->assertJsonPath('profile.account.email', 'new@example.test');
        $this->actingAs($user)->putJson('/api/client/security/password', ['current_password' => 'wrong', 'password' => 'NewPassword123!', 'password_confirmation' => 'NewPassword123!'])->assertUnprocessable();
        $this->actingAs($user)->putJson('/api/client/security/password', ['current_password' => 'Password123', 'password' => 'NewPassword123!', 'password_confirmation' => 'mismatch'])->assertUnprocessable();
        $this->actingAs($user)->putJson('/api/client/security/password', ['current_password' => 'Password123', 'password' => 'NewPassword123!', 'password_confirmation' => 'NewPassword123!'])->assertOk();
        $this->assertTrue(Hash::check('NewPassword123!', $user->fresh()->password));
    }
}
