<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\EngineeringOffice;
use App\Models\EngineerInvitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class OfficeEngineerInvitationTest extends TestCase
{
    use RefreshDatabase;

    private function office(): array
    {
        $office = EngineeringOffice::factory()->create();

        return [$office->user, $office];
    }

    private function payload(array $more = []): array
    {
        return $more + ['name' => 'Engineer One', 'email' => 'invite@example.test', 'specialization' => 'Structural', 'phone' => '123'];
    }

    public function test_office_creates_scoped_hashed_invitation(): void
    {
        Mail::fake();
        [$user,$office] = $this->office();
        $response = $this->actingAs($user)->postJson('/api/office/engineer-invitations', $this->payload(['engineering_office_id' => 999]));
        $response->assertCreated()->assertJsonMissingPath('invitation.token_hash');
        $token = $response->json('setup_token');
        $this->assertNotEmpty($token);
        $this->assertDatabaseHas('engineer_invitations', ['engineering_office_id' => $office->id, 'invited_by' => $user->id, 'email' => 'invite@example.test', 'status' => 'pending', 'token_hash' => hash('sha256', $token)]);
        $this->assertDatabaseMissing('engineer_invitations', ['token_hash' => $token]);
    }

    public function test_conflicts_and_authorization_are_enforced(): void
    {
        Mail::fake();
        [$user,$office] = $this->office();
        $this->actingAs($user)->postJson('/api/office/engineer-invitations', $this->payload())->assertCreated();
        $this->actingAs($user)->postJson('/api/office/engineer-invitations', $this->payload())->assertConflict();
        User::factory()->create(['email' => 'used@example.test']);
        $this->actingAs($user)->postJson('/api/office/engineer-invitations', $this->payload(['email' => 'used@example.test']))->assertConflict();
        $this->actingAs(User::factory()->create(['role' => UserRole::Client]))->postJson('/api/office/engineer-invitations', $this->payload(['email' => 'client@test']))->assertForbidden();
        $this->actingAs(User::factory()->create(['role' => UserRole::Engineer]))->postJson('/api/office/engineer-invitations', $this->payload(['email' => 'engineer@test']))->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->postJson('/api/office/engineer-invitations', $this->payload(['email' => 'anonymous@test']))->assertUnauthorized();
    }

    public function test_engineer_without_profile_is_rejected_as_a_safe_conflict(): void
    {
        [$user] = $this->office();
        User::factory()->create(['role' => UserRole::Engineer, 'email' => 'missing-profile@example.test']);

        $this->actingAs($user)
            ->postJson('/api/office/engineer-invitations', $this->payload(['email' => 'missing-profile@example.test']))
            ->assertConflict()
            ->assertJson(['message' => 'This engineer account does not have a valid engineer profile.'])
            ->assertJsonMissing(['exception' => 'ErrorException'])
            ->assertJsonMissing(['message' => 'Attempt to read property "full_name" on null']);
    }

    public function test_list_and_cancel_are_office_scoped(): void
    {
        [$a,$officeA] = $this->office();
        [$b,$officeB] = $this->office();
        $mine = EngineerInvitation::forceCreate(['engineering_office_id' => $officeA->id, 'invited_by' => $a->id, 'name' => 'A', 'email' => 'a@test', 'token_hash' => hash('sha256', 'a'), 'status' => 'pending', 'expires_at' => now()->addDays(3)]);
        $other = EngineerInvitation::forceCreate(['engineering_office_id' => $officeB->id, 'invited_by' => $b->id, 'name' => 'B', 'email' => 'b@test', 'token_hash' => hash('sha256', 'b'), 'status' => 'pending', 'expires_at' => now()->addDays(3)]);
        $this->actingAs($a)->getJson('/api/office/engineer-invitations')->assertOk()->assertJsonFragment(['id' => $mine->id])->assertJsonMissing(['id' => $other->id])->assertJsonMissingPath('invitations.data.0.token_hash');
        $this->actingAs($a)->patchJson('/api/office/engineer-invitations/'.$other->id.'/cancel')->assertNotFound();
        $this->actingAs($a)->patchJson('/api/office/engineer-invitations/'.$mine->id.'/cancel')->assertOk();
        $this->assertDatabaseHas('engineer_invitations', ['id' => $mine->id, 'status' => 'cancelled']);
    }

    public function test_expired_invitation_does_not_block_normalized_reinvitation(): void
    {
        Mail::fake();
        [$user, $office] = $this->office();
        EngineerInvitation::forceCreate(['engineering_office_id' => $office->id, 'invited_by' => $user->id, 'name' => 'Old', 'email' => 'expired@example.test', 'token_hash' => hash('sha256', 'expired'), 'status' => 'pending', 'expires_at' => now()->subMinute()]);
        $this->actingAs($user)->postJson('/api/office/engineer-invitations/check-email', ['email' => 'EXPIRED@example.test'])->assertOk()->assertJsonPath('status', 'new_email');
        $this->actingAs($user)->postJson('/api/office/engineer-invitations', $this->payload(['email' => 'EXPIRED@example.test']))->assertCreated();
        $this->assertSame(2, EngineerInvitation::where('engineering_office_id', $office->id)->where('email', 'expired@example.test')->count());
    }

    public function test_accepted_invitation_cannot_be_cancelled(): void
    {
        [$user, $office] = $this->office();
        $invitation = EngineerInvitation::forceCreate(['engineering_office_id' => $office->id, 'invited_by' => $user->id, 'name' => 'Engineer', 'email' => 'accepted@example.test', 'token_hash' => hash('sha256', 'accepted'), 'status' => 'accepted', 'accepted_at' => now(), 'expires_at' => now()->addDay()]);
        $this->actingAs($user)->patchJson('/api/office/engineer-invitations/'.$invitation->id.'/cancel')->assertUnprocessable();
        $this->assertDatabaseHas('engineer_invitations', ['id' => $invitation->id, 'status' => 'accepted']);
    }

    public function test_whitespace_only_name_is_rejected(): void
    {
        [$user] = $this->office();
        $this->actingAs($user)->postJson('/api/office/engineer-invitations', $this->payload(['name' => '   ', 'email' => 'space@test']))->assertUnprocessable()->assertJsonValidationErrors('name');
    }
}
