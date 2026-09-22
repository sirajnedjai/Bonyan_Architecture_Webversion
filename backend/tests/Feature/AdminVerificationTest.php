<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\ProjectRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminVerificationTest extends TestCase
{
    use RefreshDatabase;

    private function submitted(): IndependentEngineer
    {
        $user = User::factory()->create(['role' => UserRole::Engineer]);

        return IndependentEngineer::factory()->create([
            'user_id' => $user->id,
            'verification_status' => 'submitted',
            'verification_note' => 'Professional license evidence',
            'is_verified' => false,
            'status' => 'active',
        ]);
    }

    private function admin(): User
    {
        return User::factory()->create(['role' => UserRole::Admin]);
    }

    public function test_admin_can_list_and_view_safe_submitted_verifications(): void
    {
        $submitted = $this->submitted();
        $ignored = IndependentEngineer::factory()->create(['verification_status' => 'not_submitted']);

        $this->actingAs($this->admin())->getJson('/api/admin/verifications')
            ->assertOk()
            ->assertJsonPath('verifications.0.id', $submitted->id)
            ->assertJsonMissing(['id' => $ignored->id])
            ->assertJsonMissing(['user_id' => $submitted->user_id, 'password' => $submitted->user->password, 'remember_token' => $submitted->user->remember_token]);

        $this->actingAs($this->admin())->getJson("/api/admin/verifications/{$submitted->id}")
            ->assertOk()
            ->assertJsonPath('verification.engineer.name', $submitted->user->name)
            ->assertJsonPath('verification.verification_note', 'Professional license evidence')
            ->assertJsonMissing(['user' => $submitted->user->toArray(), 'independent_engineer' => $submitted->toArray()]);
    }

    public function test_only_admin_can_access_verification_apis(): void
    {
        $submitted = $this->submitted();
        $officeEngineer = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $officeEngineer->id, 'engineering_office_id' => EngineeringOffice::factory()->create()->id, 'full_name' => $officeEngineer->name, 'status' => 'active']);

        foreach ([UserRole::Client, UserRole::Office, UserRole::Engineer] as $role) {
            $this->actingAs(User::factory()->create(['role' => $role]))->getJson('/api/admin/verifications')->assertForbidden();
        }
        $this->actingAs($officeEngineer)->getJson("/api/admin/verifications/{$submitted->id}")->assertForbidden();
        $this->actingAs(User::factory()->create(['role' => UserRole::Client]))->patchJson("/api/admin/verifications/{$submitted->id}/approve", ['verification_status' => 'approved'])->assertForbidden();
    }

    public function test_admin_approves_a_submitted_verification_once_and_unlocks_proposals(): void
    {
        $submitted = $this->submitted();
        $admin = $this->admin();
        $request = ProjectRequest::factory()->create();
        $proposal = ['project_request_id' => $request->id, 'amount' => 1200, 'timeline_days' => 14, 'valid_until' => now()->addWeek()->toDateString(), 'submit' => true];

        $this->actingAs($submitted->user)->postJson('/api/engineer/independent/proposals', $proposal)->assertForbidden();
        $this->actingAs($admin)->patchJson("/api/admin/verifications/{$submitted->id}/approve", ['is_verified' => false, 'status' => 'rejected'])
            ->assertOk()->assertJsonPath('verification.verification_status', 'approved');
        $this->assertDatabaseHas('independent_engineers', ['id' => $submitted->id, 'verification_status' => 'approved', 'is_verified' => true]);
        $this->actingAs($admin)->patchJson("/api/admin/verifications/{$submitted->id}/approve")->assertConflict();
        $submitted->user->unsetRelation('independentEngineer');
        $this->actingAs($submitted->user)->postJson('/api/engineer/independent/proposals', $proposal)->assertCreated();
    }

    public function test_admin_rejects_once_and_engineer_can_resubmit_but_remains_gated(): void
    {
        $submitted = $this->submitted();
        $proposal = ['project_request_id' => ProjectRequest::factory()->create()->id, 'amount' => 1200, 'timeline_days' => 14, 'valid_until' => now()->addWeek()->toDateString(), 'submit' => true];

        $this->actingAs($this->admin())->patchJson("/api/admin/verifications/{$submitted->id}/reject", ['verification_status' => 'approved'])
            ->assertOk()->assertJsonPath('verification.verification_status', 'rejected');
        $this->assertDatabaseHas('independent_engineers', ['id' => $submitted->id, 'verification_status' => 'rejected', 'is_verified' => false]);
        $this->actingAs($this->admin())->patchJson("/api/admin/verifications/{$submitted->id}/reject")->assertConflict();
        $this->actingAs($submitted->user)->postJson('/api/engineer/independent/proposals', $proposal)->assertForbidden();
        $this->actingAs($submitted->user)->postJson('/api/engineer/independent/verification', ['note' => 'Updated license evidence'])
            ->assertOk()->assertJsonPath('status', 'submitted');
        $this->assertDatabaseHas('independent_engineers', ['id' => $submitted->id, 'verification_status' => 'submitted', 'verification_note' => 'Updated license evidence']);
    }

    public function test_invalid_decisions_return_a_conflict(): void
    {
        $profile = IndependentEngineer::factory()->create(['verification_status' => 'not_submitted', 'is_verified' => false]);
        $admin = $this->admin();
        $this->actingAs($admin)->patchJson("/api/admin/verifications/{$profile->id}/approve")->assertConflict();
        $this->actingAs($admin)->patchJson("/api/admin/verifications/{$profile->id}/reject")->assertConflict();
    }

    public function test_admin_can_manually_verify_only_not_submitted_or_rejected_providers(): void
    {
        $admin = $this->admin();
        $notSubmitted = IndependentEngineer::factory()->create(['verification_status' => 'not_submitted', 'is_verified' => false]);
        $rejected = EngineeringOffice::factory()->create(['verification_status' => 'rejected', 'is_verified' => false]);
        $submitted = IndependentEngineer::factory()->create(['verification_status' => 'submitted', 'is_verified' => false]);
        $this->actingAs($admin)->patchJson("/api/admin/verifications/{$notSubmitted->id}/manual-verify")->assertOk();
        $this->actingAs($admin)->patchJson("/api/admin/verifications/offices/{$rejected->id}/manual-verify")->assertOk();
        $this->actingAs($admin)->patchJson("/api/admin/verifications/{$submitted->id}/manual-verify")->assertConflict();
        $this->actingAs($admin)->patchJson("/api/admin/verifications/{$notSubmitted->id}/manual-verify")->assertConflict();
    }

    public function test_admin_can_view_a_safe_account_verification_overview_with_canonical_workspace_context(): void
    {
        $client = User::factory()->create(['role' => UserRole::Client, 'name' => 'Client Account']);
        $adminAccount = User::factory()->create(['role' => UserRole::Admin, 'name' => 'Admin Account']);
        $notSubmittedUser = User::factory()->create(['role' => UserRole::Engineer, 'name' => 'Independent Not Submitted']);
        IndependentEngineer::factory()->create(['user_id' => $notSubmittedUser->id, 'verification_status' => 'not_submitted', 'is_verified' => false]);
        $submitted = $this->submitted();
        $submitted->user->update(['name' => 'Independent Submitted']);
        $approvedUser = User::factory()->create(['role' => UserRole::Engineer, 'name' => 'Independent Verified']);
        IndependentEngineer::factory()->create(['user_id' => $approvedUser->id, 'verification_status' => 'approved', 'is_verified' => true]);
        $rejectedUser = User::factory()->create(['role' => UserRole::Engineer, 'name' => 'Independent Rejected']);
        IndependentEngineer::factory()->create(['user_id' => $rejectedUser->id, 'verification_status' => 'rejected', 'is_verified' => false]);
        $office = EngineeringOffice::factory()->create(['name' => 'Verified Office', 'verification_status' => 'approved', 'is_verified' => true]);
        $pendingOffice = EngineeringOffice::factory()->create(['name' => 'Pending Office', 'verification_status' => 'submitted', 'is_verified' => false]);
        $officeEngineer = User::factory()->create(['role' => UserRole::Engineer, 'name' => 'Office Engineer']);
        Engineer::query()->create(['user_id' => $officeEngineer->id, 'engineering_office_id' => $office->id, 'full_name' => $officeEngineer->name, 'status' => 'active']);

        $response = $this->actingAs($this->admin())->getJson('/api/admin/verifications/accounts')->assertOk();
        $accounts = collect($response->json('accounts.data'))->keyBy('display_name');

        $this->assertSame('Not applicable', $accounts['Client Account']['verification_label']);
        $this->assertArrayNotHasKey('Admin Account', $accounts->all());
        $this->assertSame('Independent Engineer', $accounts['Independent Not Submitted']['workspace_type']);
        $this->assertSame('Not submitted', $accounts['Independent Not Submitted']['verification_label']);
        $this->assertSame('Awaiting review', $accounts['Independent Submitted']['verification_label']);
        $this->assertTrue($accounts['Independent Submitted']['can_review']);
        $this->assertSame('Verified', $accounts['Independent Verified']['verification_label']);
        $this->assertSame('Rejected', $accounts['Independent Rejected']['verification_label']);
        $this->assertSame('Verified', $accounts['Verified Office']['verification_label']);
        $this->assertSame('Awaiting review', $accounts['Pending Office']['verification_label']);
        $this->assertTrue($accounts['Pending Office']['can_review']);
        $this->assertSame('Office Engineer', $accounts['Office Engineer']['workspace_type']);
        $this->assertSame('Covered by Office', $accounts['Office Engineer']['verification_label']);
        $this->assertSame('Verified Office', $accounts['Office Engineer']['office_name']);
        $this->assertSame('Office verified', $accounts['Office Engineer']['office_verification_label']);
        $this->assertArrayNotHasKey('password', $accounts['Independent Submitted']);
        $this->assertArrayNotHasKey('user_id', $accounts['Pending Office']);
        $this->assertArrayNotHasKey('verification_note', $accounts['Independent Submitted']);
    }

    public function test_account_overview_filters_and_requires_an_admin(): void
    {
        $office = EngineeringOffice::factory()->create(['verification_status' => 'approved']);
        $officeEngineer = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $officeEngineer->id, 'engineering_office_id' => $office->id, 'full_name' => $officeEngineer->name, 'status' => 'active']);
        User::factory()->create(['role' => UserRole::Client]);
        $admin = $this->admin();

        $this->actingAs($admin)->getJson('/api/admin/verifications/accounts?account_type=office_engineer')
            ->assertOk()->assertJsonCount(1, 'accounts.data')->assertJsonPath('accounts.data.0.verification_status', 'covered_by_office');
        $this->actingAs($admin)->getJson('/api/admin/verifications/accounts?verification_status=not_applicable')
            ->assertOk()->assertJsonCount(1, 'accounts.data');

        foreach ([UserRole::Client, UserRole::Office, UserRole::Engineer] as $role) {
            $this->actingAs(User::factory()->create(['role' => $role]))->getJson('/api/admin/verifications/accounts')->assertForbidden();
        }
    }
}
