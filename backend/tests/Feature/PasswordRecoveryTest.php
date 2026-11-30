<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class PasswordRecoveryTest extends TestCase
{
    use RefreshDatabase;

    public function test_request_is_generic_and_notification_links_to_frontend(): void
    {
        Notification::fake();
        config(['app.frontend_url' => 'https://frontend.example.test']);
        $user = User::factory()->create(['role' => UserRole::Client]);
        $known = $this->postJson('/api/forgot-password', ['email' => $user->email])->assertOk();
        $unknown = $this->postJson('/api/forgot-password', ['email' => 'unknown@example.test'])->assertOk();
        $this->assertSame($known->json(), $unknown->json());
        Notification::assertSentTo($user, ResetPassword::class, function ($notification) use ($user) {
            $url = $notification->toMail($user)->actionUrl;
            return str_starts_with($url, 'https://frontend.example.test/reset-password/') && str_contains($url, 'email='.rawurlencode($user->email));
        });
        $this->postJson('/api/forgot-password', ['email' => 'invalid'])->assertUnprocessable();
    }

    public function test_valid_token_changes_password_rejects_reuse_and_revokes_database_sessions(): void
    {
        $user = User::factory()->create(['role' => UserRole::Client, 'password' => Hash::make('OldPassword123')]);
        $token = Password::broker()->createToken($user);
        DB::table('sessions')->insert(['id' => 'test-session', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()]);
        $data = ['email' => $user->email, 'token' => $token, 'password' => 'NewPassword123', 'password_confirmation' => 'NewPassword123'];
        $this->postJson('/api/reset-password', $data)->assertOk();
        $this->assertTrue(Hash::check('NewPassword123', $user->fresh()->password));
        $this->assertDatabaseMissing('sessions', ['id' => 'test-session']);
        $this->postJson('/api/reset-password', $data)->assertUnprocessable();
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'OldPassword123'])->assertUnprocessable();
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'NewPassword123'])->assertOk();
    }

    public function test_invalid_expired_unknown_and_invalid_input_are_rejected(): void
    {
        $user = User::factory()->create(['password' => Hash::make('OldPassword123')]);
        $token = Password::broker()->createToken($user);
        $data = ['email' => $user->email, 'token' => $token, 'password' => 'NewPassword123', 'password_confirmation' => 'NewPassword123'];
        $this->postJson('/api/reset-password', [...$data, 'token' => 'invalid'])->assertUnprocessable();
        DB::table('password_reset_tokens')->where('email', $user->email)->update(['created_at' => now()->subHours(2)]);
        $this->postJson('/api/reset-password', $data)->assertUnprocessable();
        $this->postJson('/api/reset-password', [...$data, 'email' => 'unknown@example.test'])->assertUnprocessable();
        $this->postJson('/api/reset-password', [...$data, 'email' => 'invalid'])->assertUnprocessable();
        $this->postJson('/api/reset-password', [...$data, 'password' => 'weak', 'password_confirmation' => 'weak'])->assertUnprocessable();
        $this->postJson('/api/reset-password', [...$data, 'password_confirmation' => 'different'])->assertUnprocessable();
        $this->assertTrue(Hash::check('OldPassword123', $user->fresh()->password));
    }
}
