<?php

namespace Tests\Feature;

use App\Enums\ProjectStatus;
use App\Enums\UserRole;
use App\Models\Contract;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\Project;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeEngineerMembershipRemovalTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0: User, 1: EngineeringOffice, 2: Engineer} */
    private function office(): array
    {
        $office = EngineeringOffice::factory()->create();
        $user = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = Engineer::query()->create([
            'user_id' => $user->id,
            'engineering_office_id' => $office->id,
            'full_name' => $user->name,
            'status' => 'active',
        ]);

        return [$office->user, $office, $engineer];
    }

    private function officeProject(EngineeringOffice $office, ProjectStatus $status): Project
    {
        $project = Project::factory()->create(['status' => $status]);
        $quotation = Quotation::factory()->create([
            'proposer_type' => EngineeringOffice::class,
            'proposer_id' => $office->id,
        ]);
        Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $quotation->id]);

        return $project;
    }

    public function test_office_admin_can_end_own_membership_without_deleting_accounts_or_history(): void
    {
        [$admin, $office, $engineer] = $this->office();
        $completed = $this->officeProject($office, ProjectStatus::Completed);
        $cancelled = $this->officeProject($office, ProjectStatus::Cancelled);
        $completed->engineers()->attach($engineer->id, ['assignment_role' => 'Architect']);
        $cancelled->engineers()->attach($engineer->id, ['assignment_role' => 'Reviewer']);

        $this->actingAs($admin)->deleteJson("/api/office/engineers/{$engineer->id}/membership")
            ->assertOk()
            ->assertJsonPath('message', 'Engineer removed from Office successfully.');

        $this->assertDatabaseHas('users', ['id' => $engineer->user_id, 'role' => UserRole::Engineer->value]);
        $this->assertDatabaseHas('engineers', ['id' => $engineer->id, 'engineering_office_id' => null]);
        $this->assertDatabaseHas('project_engineers', ['project_id' => $completed->id, 'engineer_id' => $engineer->id, 'assignment_role' => 'Architect']);
        $this->assertDatabaseHas('project_engineers', ['project_id' => $cancelled->id, 'engineer_id' => $engineer->id, 'assignment_role' => 'Reviewer']);
    }

    public function test_live_assignments_block_removal_and_preserve_membership(): void
    {
        [$admin, $office, $engineer] = $this->office();
        $active = $this->officeProject($office, ProjectStatus::Active);
        $active->engineers()->attach($engineer->id);

        $this->actingAs($admin)->deleteJson("/api/office/engineers/{$engineer->id}/membership")
            ->assertConflict()
            ->assertJsonPath('active_assignments_count', 1);

        $this->assertDatabaseHas('engineers', ['id' => $engineer->id, 'engineering_office_id' => $office->id]);
        $this->assertDatabaseHas('project_engineers', ['project_id' => $active->id, 'engineer_id' => $engineer->id]);
    }

    public function test_removal_is_office_scoped_and_rejects_other_roles_and_independent_engineers(): void
    {
        [$adminA, $officeA, $engineerA] = $this->office();
        [$adminB, , $engineerB] = $this->office();
        $independentUser = User::factory()->create(['role' => UserRole::Engineer]);
        $independent = Engineer::query()->create(['user_id' => $independentUser->id, 'full_name' => $independentUser->name, 'status' => 'active']);

        $this->actingAs($adminA)->deleteJson("/api/office/engineers/{$engineerB->id}/membership")->assertNotFound();
        $this->actingAs($adminA)->deleteJson("/api/office/engineers/{$independent->id}/membership")->assertNotFound();
        $this->actingAs(User::factory()->create(['role' => UserRole::Client]))->deleteJson("/api/office/engineers/{$engineerA->id}/membership")->assertForbidden();
        $this->actingAs($engineerA->user)->deleteJson("/api/office/engineers/{$engineerA->id}/membership")->assertForbidden();
        $this->deleteJson("/api/office/engineers/{$engineerA->id}/membership")->assertForbidden();

        $this->assertDatabaseHas('engineers', ['id' => $engineerA->id, 'engineering_office_id' => $officeA->id]);
    }

    public function test_removed_engineer_immediately_loses_office_workspace_access_and_resolves_unaffiliated(): void
    {
        [$admin, , $engineer] = $this->office();
        $this->actingAs($admin)->deleteJson("/api/office/engineers/{$engineer->id}/membership")->assertOk();

        $this->actingAs($engineer->user)->getJson('/api/engineer/office/dashboard')->assertForbidden();
        $this->actingAs($engineer->user)->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('user.engineer_workspace', 'unresolved');
        $this->actingAs($engineer->user)->getJson('/api/engineer/independent/dashboard')->assertForbidden();
    }
}
