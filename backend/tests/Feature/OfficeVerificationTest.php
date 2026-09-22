<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\EngineeringOffice;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_office_submits_resubmits_and_admin_decides_once_with_safe_dtos(): void
    {
        $office = EngineeringOffice::factory()->create(['verification_status' => 'not_submitted', 'is_verified' => false]);
        $officeUser = $office->user;
        $otherOfficeUser = EngineeringOffice::factory()->create(['verification_status' => 'not_submitted'])->user;
        $admin = User::factory()->create(['role' => UserRole::Admin]);

        $this->actingAs($officeUser)->postJson('/api/office/verification', ['note' => 'Professional office information'])->assertOk()->assertJsonPath('verification.status', 'submitted');
        $this->actingAs($otherOfficeUser)->getJson('/api/office/verification')->assertOk()->assertJsonPath('verification.status', 'not_submitted');
        $this->actingAs($admin)->getJson('/api/admin/dashboard')->assertOk()->assertJsonPath('pending_verifications', 1);
        $this->actingAs($admin)->getJson('/api/admin/verifications/offices')->assertOk()->assertJsonPath('verifications.0.office.name', $office->name)->assertJsonMissing(['user_id' => $office->user_id, 'user' => $office->user->toArray()]);
        $this->actingAs($admin)->patchJson("/api/admin/verifications/offices/{$office->id}/approve", ['is_verified' => false])->assertOk()->assertJsonPath('verification.verification_status', 'approved');
        $this->assertDatabaseHas('engineering_offices', ['id' => $office->id, 'verification_status' => 'approved', 'is_verified' => true]);
        $this->actingAs($admin)->patchJson("/api/admin/verifications/offices/{$office->id}/approve")->assertConflict();
        $this->actingAs($officeUser)->postJson('/api/office/verification', ['note' => 'Again'])->assertStatus(422);
    }

    public function test_admin_rejection_allows_office_resubmission_and_non_admins_cannot_decide(): void
    {
        $office = EngineeringOffice::factory()->create(['verification_status' => 'submitted', 'verification_note' => 'Initial note', 'is_verified' => false]);
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $this->actingAs($office->user)->patchJson("/api/admin/verifications/offices/{$office->id}/reject")->assertForbidden();
        $this->actingAs($admin)->patchJson("/api/admin/verifications/offices/{$office->id}/reject")->assertOk()->assertJsonPath('verification.verification_status', 'rejected');
        $this->actingAs($office->user)->postJson('/api/office/verification', ['note' => 'Revised information'])->assertOk()->assertJsonPath('verification.status', 'submitted');
    }
}
