<?php

namespace Tests\Feature;

use App\Models\EngineeringOffice;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class EngineerRegistrationInvitationIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registered_engineer_can_be_invited_and_accept_with_original_account(): void
    {
        Mail::fake();
        $this->postJson('/register', ['name' => 'Test Engineer', 'email' => 'engineer@example.test', 'role' => 'engineer', 'password' => 'StrongPassword1!', 'password_confirmation' => 'StrongPassword1!'])->assertCreated();
        $engineer = User::where('email', 'engineer@example.test')->firstOrFail();
        $this->assertDatabaseHas('engineers', ['user_id' => $engineer->id, 'engineering_office_id' => null]);
        $this->assertDatabaseHas('independent_engineers', ['user_id' => $engineer->id]);
        $this->actingAs($engineer)->postJson('/api/engineer/independent/verification', ['note' => 'Professional license evidence'])->assertOk();
        $admin = User::factory()->create(['role' => \App\Enums\UserRole::Admin]);
        $profile = $engineer->independentEngineer;
        $this->actingAs($admin)->patchJson('/api/admin/verifications/'.$profile->id.'/approve')->assertOk();
        $this->assertDatabaseHas('independent_engineers', ['id' => $profile->id, 'is_verified' => true, 'verification_status' => 'approved']);
        $this->assertFalse($engineer->fresh()->is_verified);
        $office = EngineeringOffice::factory()->create();
        $this->actingAs($office->user)->postJson('/api/office/engineer-invitations/check-email', ['email' => $engineer->email])->assertOk()->assertJsonPath('status', 'existing_independent_engineer');
        $invitation = $this->actingAs($office->user)->postJson('/api/office/engineer-invitations', ['name' => $engineer->name, 'email' => $engineer->email])->assertCreated();
        $this->assertNull($engineer->engineerProfile->engineering_office_id);
        $this->actingAs($engineer)->postJson('/api/engineer-invitations/'.$invitation->json('setup_token').'/accept', [])->assertUnprocessable()->assertJsonValidationErrors('policy_acknowledged');
        $this->assertDatabaseHas('engineers', ['user_id' => $engineer->id, 'engineering_office_id' => null]);
        $this->actingAs($engineer)->postJson('/api/engineer-invitations/'.$invitation->json('setup_token').'/accept', ['policy_acknowledged' => true])->assertCreated()->assertJsonPath('user.id', (string) $engineer->id);
        $this->assertDatabaseHas('engineer_invitations', ['policy_acknowledged_by' => $engineer->id, 'policy_version' => \App\Actions\AcceptEngineerInvitationAction::POLICY_VERSION]);
        $this->assertNotNull($engineer->fresh()->engineerProfile->membership_policy_acknowledged_at);
        $this->assertSame('office', $engineer->fresh()->engineerWorkspace()->value);
        $this->assertDatabaseHas('engineers', ['user_id' => $engineer->id, 'engineering_office_id' => $office->id]);
    }

    public function test_registration_normalizes_email_before_duplicate_validation(): void
    {
        $payload = ['name' => 'Normalized Engineer', 'email' => ' Engineer@Example.test ', 'role' => 'engineer', 'password' => 'StrongPassword1!', 'password_confirmation' => 'StrongPassword1!'];
        $this->postJson('/api/register', $payload)->assertCreated();
        $this->assertDatabaseHas('users', ['email' => 'engineer@example.test']);
        $this->app['auth']->guard('web')->logout();
        $this->postJson('/api/register', $payload)->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_reconciliation_is_dry_by_default_and_idempotent(): void
    {
        $this->postJson('/register', ['name' => 'Audit Engineer', 'email' => 'audit@example.test', 'role' => 'engineer', 'password' => 'StrongPassword1!', 'password_confirmation' => 'StrongPassword1!'])->assertCreated();
        $user = User::where('email', 'audit@example.test')->firstOrFail();
        $user->engineerProfile()->forceDelete();
        $this->artisan('engineers:reconcile')->assertSuccessful();
        $this->assertDatabaseMissing('engineers', ['user_id' => $user->id]);
        $this->artisan('engineers:reconcile', ['--apply' => true])->assertSuccessful();
        $this->artisan('engineers:reconcile', ['--apply' => true])->assertSuccessful();
        $this->assertSame(1, $user->engineerProfile()->count());
        $this->assertNull($user->engineerProfile()->firstOrFail()->engineering_office_id);
    }

    public function test_legacy_independent_profile_is_eligible_and_reconciled_on_acceptance(): void
    {
        Mail::fake();
        $this->postJson('/register', ['name' => 'Legacy Engineer', 'email' => 'legacy@example.test', 'role' => 'engineer', 'password' => 'StrongPassword1!', 'password_confirmation' => 'StrongPassword1!'])->assertCreated();
        $engineer = User::where('email', 'legacy@example.test')->firstOrFail();
        $engineer->engineerProfile()->forceDelete();
        $office = EngineeringOffice::factory()->create();
        $this->actingAs($office->user)->postJson('/api/office/engineer-invitations/check-email', ['email' => $engineer->email])->assertJsonPath('status', 'existing_independent_engineer');
        $invite = $this->actingAs($office->user)->postJson('/api/office/engineer-invitations', ['name' => $engineer->name, 'email' => $engineer->email])->assertCreated();
        $this->actingAs($engineer)->postJson('/api/engineer-invitations/'.$invite->json('setup_token').'/accept', ['policy_acknowledged' => true])->assertCreated();
        $this->assertDatabaseHas('engineers', ['user_id' => $engineer->id, 'engineering_office_id' => $office->id]);
    }
}
