<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\AccountSessionReference;
use App\Models\EngineeringOffice;
use App\Models\OfficeSecurityEvent;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class OfficeSecurityPassOneTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config()->set('session.driver', 'database');
    }

    public function test_security_returns_safe_current_first_session_dtos_only_for_the_owner(): void
    {
        $office = EngineeringOffice::factory()->create();
        $otherOffice = EngineeringOffice::factory()->create();
        [$currentId, $currentReference] = $this->currentSessionFor($office->user);
        [$otherId, $otherReference] = $this->sessionFor($office->user, 'other-session');
        $this->sessionFor($otherOffice->user, 'foreign-session');

        $this->asSession($currentId)->getJson('/api/office/security')
            ->assertOk()
            ->assertJsonPath('sessions.0.id', $currentReference->public_id)
            ->assertJsonPath('sessions.0.current', true)
            ->assertJsonPath('sessions.1.id', $otherReference->public_id)
            ->assertJsonPath('sessions.1.current', false)
            ->assertJsonStructure(['sessions' => [['id', 'current', 'ip_address', 'user_agent', 'last_activity_at', 'device' => ['browser', 'platform', 'label']]], 'security_events' => ['data', 'pagination'], 'timezone'])
            ->assertJsonMissing(['id' => $currentId])
            ->assertJsonMissing(['id' => $otherId])
            ->assertJsonMissingPath('sessions.0.session_id')
            ->assertJsonMissingPath('sessions.0.payload')
            ->assertJsonMissingPath('sessions.0.user_id');
    }

    public function test_other_session_is_revoked_and_cannot_authenticate_again(): void
    {
        $office = EngineeringOffice::factory()->create();
        [$currentId] = $this->currentSessionFor($office->user);
        [$otherId, $otherReference] = $this->sessionFor($office->user, 'other-session');

        $this->asSession($currentId)->deleteJson('/api/office/security/sessions/'.$otherReference->public_id)
            ->assertOk();

        $this->assertDatabaseMissing('sessions', ['id' => $otherId]);
        $this->assertDatabaseMissing('account_session_references', ['public_id' => $otherReference->public_id]);
        $this->assertDatabaseHas('office_security_events', ['engineering_office_id' => $office->id, 'event_type' => 'session_revoked']);
        $this->assertDatabaseMissing('sessions', ['id' => $otherId]);
    }

    public function test_current_or_foreign_session_references_cannot_be_revoked(): void
    {
        $office = EngineeringOffice::factory()->create();
        $otherOffice = EngineeringOffice::factory()->create();
        [$currentId, $currentReference] = $this->currentSessionFor($office->user);
        [, $foreignReference] = $this->sessionFor($otherOffice->user, 'foreign-session');

        $this->asSession($currentId)->deleteJson('/api/office/security/sessions/'.$currentReference->public_id)
            ->assertUnprocessable();
        $this->asSession($currentId)->deleteJson('/api/office/security/sessions/'.$foreignReference->public_id)
            ->assertNotFound();
        $this->asSession($currentId)->deleteJson('/api/office/security/sessions/'.Str::uuid())
            ->assertNotFound();
    }

    public function test_revoke_all_other_sessions_preserves_current_and_rotates_remember_token(): void
    {
        $office = EngineeringOffice::factory()->create();
        $office->user->forceFill(['remember_token' => 'old-remember-token'])->save();
        [$currentId] = $this->currentSessionFor($office->user);
        [$otherId] = $this->sessionFor($office->user, 'other-session');
        [$foreignId] = $this->sessionFor(EngineeringOffice::factory()->create()->user, 'foreign-session');

        $this->asSession($currentId)->deleteJson('/api/office/security/sessions')
            ->assertOk()
            ->assertJsonPath('sessions_revoked', 1);

        $this->assertDatabaseHas('sessions', ['id' => $currentId]);
        $this->assertDatabaseMissing('sessions', ['id' => $otherId]);
        $this->assertDatabaseHas('sessions', ['id' => $foreignId]);
        $this->assertNotSame('old-remember-token', $office->user->fresh()->remember_token);
        $this->assertDatabaseHas('office_security_events', ['engineering_office_id' => $office->id, 'event_type' => 'other_sessions_revoked']);
    }

    public function test_password_change_uses_strong_password_rotates_current_session_and_revokes_others(): void
    {
        $office = EngineeringOffice::factory()->create();
        $office->user->forceFill(['password' => Hash::make('CurrentPassword1'), 'remember_token' => 'old-remember-token'])->save();
        [$currentId] = $this->currentSessionFor($office->user);
        [$otherId] = $this->sessionFor($office->user, 'other-session');

        $this->asSession($currentId)->putJson('/api/office/security/password', ['current_password' => 'CurrentPassword1', 'password' => 'weakpass', 'password_confirmation' => 'weakpass'])
            ->assertUnprocessable();
        $this->assertDatabaseMissing('office_security_events', ['event_type' => 'password_changed']);

        $response = $this->asSession($currentId)->putJson('/api/office/security/password', ['current_password' => 'CurrentPassword1', 'password' => 'AnotherPassword1', 'password_confirmation' => 'AnotherPassword1'])
            ->assertOk();

        $this->assertTrue(Hash::check('AnotherPassword1', $office->user->fresh()->password));
        $this->assertNotSame('old-remember-token', $office->user->fresh()->remember_token);
        $this->assertDatabaseMissing('sessions', ['id' => $otherId]);
        $this->assertDatabaseHas('office_security_events', ['engineering_office_id' => $office->id, 'event_type' => 'password_changed']);
        $this->assertDatabaseMissing('account_session_references', ['session_id' => $currentId]);
        $newCookie = $response->getCookie(config('session.cookie'));
        $this->assertNotNull($newCookie);
        $this->withCredentials()->withUnencryptedCookie(config('session.cookie'), $newCookie->getValue())->getJson('/api/me')->assertOk();
    }

    public function test_security_event_resource_is_personal_paginated_and_safe(): void
    {
        $office = EngineeringOffice::factory()->create();
        [$currentId] = $this->currentSessionFor($office->user);
        OfficeSecurityEvent::query()->create(['engineering_office_id' => $office->id, 'user_id' => $office->user->id, 'event_type' => 'other_sessions_revoked', 'metadata' => ['sessions_revoked' => 2, 'session_id' => 'secret'], 'ip_address' => '127.0.0.1', 'user_agent' => 'Mozilla/5.0 Chrome/120.0 Linux']);
        OfficeSecurityEvent::query()->create(['engineering_office_id' => EngineeringOffice::factory()->create()->id, 'user_id' => null, 'event_type' => 'password_changed']);

        $this->asSession($currentId)->getJson('/api/office/security')
            ->assertOk()
            ->assertJsonPath('security_events.data.0.type', 'other_sessions_revoked')
            ->assertJsonPath('security_events.data.0.details.sessions_revoked', 2)
            ->assertJsonMissing(['secret'])
            ->assertJsonMissingPath('security_events.data.0.actor.email')
            ->assertJsonMissingPath('security_events.data.0.metadata')
            ->assertJsonMissingPath('security_events.data.0.user_id');
    }

    public function test_password_change_and_session_mutations_are_throttled(): void
    {
        $office = EngineeringOffice::factory()->create();
        $office->user->forceFill(['password' => Hash::make('CurrentPassword1')])->save();
        [$currentId] = $this->currentSessionFor($office->user);

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->asSession($currentId)->putJson('/api/office/security/password', [
                'current_password' => 'CurrentPassword1',
                'password' => 'weakpass',
                'password_confirmation' => 'weakpass',
            ])->assertUnprocessable();
        }
        $this->asSession($currentId)->putJson('/api/office/security/password', [
            'current_password' => 'CurrentPassword1',
            'password' => 'weakpass',
            'password_confirmation' => 'weakpass',
        ])->assertTooManyRequests();

        for ($attempt = 0; $attempt < 20; $attempt++) {
            $this->asSession($currentId)->deleteJson('/api/office/security/sessions/'.Str::uuid())->assertNotFound();
        }
        $this->asSession($currentId)->deleteJson('/api/office/security/sessions/'.Str::uuid())->assertTooManyRequests();
    }

    public function test_only_office_owners_can_access_office_security(): void
    {
        $this->getJson('/api/office/security')->assertUnauthorized();
        foreach ([UserRole::Client, UserRole::Engineer] as $role) {
            $this->actingAs(User::factory()->create(['role' => $role]))->getJson('/api/office/security')->assertForbidden();
        }
    }

    /** @return array{string, AccountSessionReference} */
    private function sessionFor(User $user, string $sessionId): array
    {
        $guard = app('auth')->guard('web')->getName();
        DB::table('sessions')->insert([
            'id' => $sessionId,
            'user_id' => $user->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'Mozilla/5.0 Chrome/120.0 Linux',
            'payload' => base64_encode(serialize([$guard => $user->id, '_token' => Str::random(40)])),
            'last_activity' => now()->timestamp,
        ]);

        return [$sessionId, AccountSessionReference::query()->create(['public_id' => (string) Str::uuid(), 'session_id' => $sessionId, 'user_id' => $user->id])];
    }

    /** @return array{string, AccountSessionReference} */
    private function currentSessionFor(User $user): array
    {
        return $this->sessionFor($user, Str::random(40));
    }

    private function asSession(string $sessionId): static
    {
        return $this->withCredentials()->withCookie(config('session.cookie'), $sessionId);
    }
}
