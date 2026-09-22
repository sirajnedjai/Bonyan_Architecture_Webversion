<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\AccountSecurityEvent;
use App\Models\AccountSessionReference;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\IndependentEngineerSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class IndependentEngineerSecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config()->set('session.driver', 'database');
    }

    public function test_security_overview_is_current_first_timezone_aware_and_safe(): void
    {
        $engineer = $this->engineer();
        [$currentId, $currentReference] = $this->currentSessionFor($engineer->user, now()->timestamp);
        [$otherId, $otherReference] = $this->sessionFor($engineer->user, 'other-session', now()->subMinute()->timestamp);
        $this->sessionFor($this->engineer()->user, 'foreign-session', now()->timestamp);
        IndependentEngineerSetting::create(['user_id' => $engineer->user_id, 'timezone' => 'Africa/Algiers']);
        AccountSecurityEvent::create([
            'user_id' => $engineer->user_id,
            'type' => 'other_sessions_revoked',
            'metadata' => ['revoked_count' => 2, 'session_id' => 'secret'],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'Mozilla/5.0 Chrome/120.0 Linux',
        ]);

        $this->asSession($currentId)->getJson('/api/engineer/independent/security')
            ->assertOk()
            ->assertJsonPath('sessions.0.id', $currentReference->public_id)
            ->assertJsonPath('sessions.0.current', true)
            ->assertJsonPath('sessions.1.id', $otherReference->public_id)
            ->assertJsonPath('sessions.1.current', false)
            ->assertJsonPath('sessions.0.device.label', 'Chrome on Linux')
            ->assertJsonPath('timezone', 'Africa/Algiers')
            ->assertJsonPath('security_events.data.0.type', 'other_sessions_revoked')
            ->assertJsonPath('security_events.data.0.details.revoked_count', 2)
            ->assertJsonStructure(['sessions' => [['id', 'current', 'ip_address', 'last_activity_at', 'device' => ['browser', 'platform', 'label']]], 'security_events' => ['data', 'pagination'], 'timezone'])
            ->assertJsonMissing(['id' => $currentId])
            ->assertJsonMissing(['id' => $otherId])
            ->assertJsonMissing(['secret'])
            ->assertJsonMissingPath('sessions.0.user_agent')
            ->assertJsonMissingPath('sessions.0.session_id')
            ->assertJsonMissingPath('sessions.0.payload')
            ->assertJsonMissingPath('sessions.0.user_id')
            ->assertJsonMissingPath('security_events.data.0.metadata')
            ->assertJsonMissingPath('security_events.data.0.user_id')
            ->assertJsonMissingPath('security_events.data.0.actor.email');
    }

    public function test_other_and_all_session_revocation_are_owned_and_account_scoped(): void
    {
        $engineer = $this->engineer();
        $engineer->user->forceFill(['remember_token' => 'old-remember-token'])->save();
        [$currentId, $currentReference] = $this->currentSessionFor($engineer->user);
        [$otherId, $otherReference] = $this->sessionFor($engineer->user, 'other-session');
        $foreign = $this->engineer();
        [$foreignId, $foreignReference] = $this->sessionFor($foreign->user, 'foreign-session');

        $this->asSession($currentId)->deleteJson('/api/engineer/independent/security/sessions/'.$currentReference->public_id)
            ->assertUnprocessable();
        $this->asSession($currentId)->deleteJson('/api/engineer/independent/security/sessions/'.$foreignReference->public_id)
            ->assertNotFound();
        $this->asSession($currentId)->deleteJson('/api/engineer/independent/security/sessions/'.Str::uuid())
            ->assertNotFound();
        $this->asSession($currentId)->deleteJson('/api/engineer/independent/security/sessions/'.$otherReference->public_id)
            ->assertOk();

        $this->assertDatabaseMissing('sessions', ['id' => $otherId]);
        $this->assertDatabaseMissing('account_session_references', ['public_id' => $otherReference->public_id]);
        $this->assertDatabaseHas('sessions', ['id' => $currentId]);
        $this->assertDatabaseHas('account_security_events', ['user_id' => $engineer->user_id, 'type' => 'session_revoked']);

        [, $anotherReference] = $this->sessionFor($engineer->user, 'another-session');
        $this->asSession($currentId)->deleteJson('/api/engineer/independent/security/sessions')
            ->assertOk()
            ->assertJsonPath('sessions_revoked', 1);

        $this->assertDatabaseHas('sessions', ['id' => $currentId]);
        $this->assertDatabaseMissing('account_session_references', ['public_id' => $anotherReference->public_id]);
        $this->assertDatabaseHas('sessions', ['id' => $foreignId]);
        $this->assertNotSame('old-remember-token', $engineer->user->fresh()->remember_token);
        $this->assertDatabaseHas('account_security_events', ['user_id' => $engineer->user_id, 'type' => 'other_sessions_revoked']);
    }

    public function test_password_change_is_strong_rotates_current_session_and_revokes_others(): void
    {
        $engineer = $this->engineer();
        $engineer->user->forceFill(['password' => Hash::make('CurrentPassword1'), 'remember_token' => 'old-remember-token'])->save();
        [$currentId] = $this->currentSessionFor($engineer->user);
        [$otherId] = $this->sessionFor($engineer->user, 'other-session');

        $this->asSession($currentId)->putJson('/api/engineer/independent/security/password', [
            'current_password' => 'wrong',
            'password' => 'AnotherPassword1',
            'password_confirmation' => 'AnotherPassword1',
        ])->assertUnprocessable();
        $this->asSession($currentId)->putJson('/api/engineer/independent/security/password', [
            'current_password' => 'CurrentPassword1',
            'password' => 'weakpass',
            'password_confirmation' => 'weakpass',
        ])->assertUnprocessable();
        $this->assertDatabaseMissing('account_security_events', ['user_id' => $engineer->user_id, 'type' => 'password_changed']);

        $response = $this->asSession($currentId)->putJson('/api/engineer/independent/security/password', [
            'current_password' => 'CurrentPassword1',
            'password' => 'AnotherPassword1',
            'password_confirmation' => 'AnotherPassword1',
        ])->assertOk()->assertJsonPath('other_sessions_revoked', 1);

        $this->assertTrue(Hash::check('AnotherPassword1', $engineer->user->fresh()->password));
        $this->assertNotSame('old-remember-token', $engineer->user->fresh()->remember_token);
        $this->assertDatabaseMissing('sessions', ['id' => $otherId]);
        $this->assertDatabaseMissing('account_session_references', ['session_id' => $currentId]);
        $this->assertDatabaseHas('account_security_events', ['user_id' => $engineer->user_id, 'type' => 'password_changed']);
        $newCookie = $response->getCookie(config('session.cookie'));
        $this->assertNotNull($newCookie);
        $this->withCredentials()->withUnencryptedCookie(config('session.cookie'), $newCookie->getValue())
            ->getJson('/api/me')
            ->assertOk();
    }

    public function test_security_events_are_paginated_and_access_is_restricted(): void
    {
        $this->getJson('/api/engineer/independent/security')->assertUnauthorized();
        $engineer = $this->engineer();
        [$currentId] = $this->currentSessionFor($engineer->user);
        $latestEvent = null;
        foreach (range(1, 31) as $number) {
            $latestEvent = AccountSecurityEvent::create(['user_id' => $engineer->user_id, 'type' => 'password_changed', 'metadata' => ['secret' => $number]]);
        }

        $this->asSession($currentId)->getJson('/api/engineer/independent/security')
            ->assertOk()
            ->assertJsonPath('security_events.pagination.per_page', 30)
            ->assertJsonPath('security_events.pagination.total', 31)
            ->assertJsonPath('security_events.pagination.last_page', 2)
            ->assertJsonPath('security_events.data.0.id', $latestEvent->id)
            ->assertJsonCount(30, 'security_events.data')
            ->assertJsonMissing(['secret']);
        foreach ([UserRole::Client, UserRole::Office, UserRole::Admin] as $role) {
            $this->actingAs(User::factory()->create(['role' => $role]))->getJson('/api/engineer/independent/security')->assertForbidden();
        }
        $this->actingAs(User::factory()->create(['role' => UserRole::Engineer]))->getJson('/api/engineer/independent/security')->assertForbidden();
        $officeEngineer = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::create(['user_id' => $officeEngineer->id, 'engineering_office_id' => EngineeringOffice::factory()->create()->id, 'full_name' => $officeEngineer->name, 'slug' => Str::uuid(), 'specialization' => 'Structural']);
        $this->actingAs($officeEngineer)->getJson('/api/engineer/independent/security')->assertForbidden();
    }

    public function test_password_and_session_mutations_use_the_established_throttles(): void
    {
        $engineer = $this->engineer();
        $engineer->user->forceFill(['password' => Hash::make('CurrentPassword1')])->save();
        [$currentId] = $this->currentSessionFor($engineer->user);

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->asSession($currentId)->putJson('/api/engineer/independent/security/password', [
                'current_password' => 'CurrentPassword1',
                'password' => 'weakpass',
                'password_confirmation' => 'weakpass',
            ])->assertUnprocessable();
        }
        $this->asSession($currentId)->putJson('/api/engineer/independent/security/password', [
            'current_password' => 'CurrentPassword1',
            'password' => 'weakpass',
            'password_confirmation' => 'weakpass',
        ])->assertTooManyRequests();

        for ($attempt = 0; $attempt < 20; $attempt++) {
            $this->asSession($currentId)->deleteJson('/api/engineer/independent/security/sessions/'.Str::uuid())
                ->assertNotFound();
        }
        $this->asSession($currentId)->deleteJson('/api/engineer/independent/security/sessions/'.Str::uuid())
            ->assertTooManyRequests();
    }

    public function test_security_defaults_to_utc_when_no_independent_settings_exist(): void
    {
        $engineer = $this->engineer();
        [$currentId] = $this->currentSessionFor($engineer->user);

        $this->asSession($currentId)->getJson('/api/engineer/independent/security')
            ->assertOk()
            ->assertJsonPath('timezone', 'UTC');
    }

    private function engineer(): IndependentEngineer
    {
        return IndependentEngineer::factory()->create(['status' => 'active']);
    }

    /** @return array{string, AccountSessionReference} */
    private function sessionFor(User $user, string $sessionId, ?int $lastActivity = null): array
    {
        $guard = app('auth')->guard('web')->getName();
        DB::table('sessions')->insert([
            'id' => $sessionId,
            'user_id' => $user->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'Mozilla/5.0 Chrome/120.0 Linux',
            'payload' => base64_encode(serialize([$guard => $user->id, '_token' => Str::random(40)])),
            'last_activity' => $lastActivity ?? now()->timestamp,
        ]);

        return [$sessionId, AccountSessionReference::create(['public_id' => (string) Str::uuid(), 'session_id' => $sessionId, 'user_id' => $user->id])];
    }

    /** @return array{string, AccountSessionReference} */
    private function currentSessionFor(User $user, ?int $lastActivity = null): array
    {
        return $this->sessionFor($user, Str::random(40), $lastActivity);
    }

    private function asSession(string $sessionId): static
    {
        return $this->withCredentials()->withCookie(config('session.cookie'), $sessionId);
    }
}
