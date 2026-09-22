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

class OfficeEngineerManagementTest extends TestCase
{
    use RefreshDatabase;

    private function office(): array
    {
        $office = EngineeringOffice::factory()->create();
        $engineerUser = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = Engineer::query()->create([
            'user_id' => $engineerUser->id,
            'engineering_office_id' => $office->id,
            'full_name' => $engineerUser->name,
            'specialization' => 'Civil Engineering',
            'status' => 'active',
        ]);

        return [$office->user, $office, $engineer];
    }

    private function projectFor(EngineeringOffice $office, ProjectStatus $status = ProjectStatus::Active): Project
    {
        $project = Project::factory()->create(['status' => $status]);
        $quotation = Quotation::factory()->create(['proposer_type' => EngineeringOffice::class, 'proposer_id' => $office->id]);
        Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $quotation->id]);

        return $project;
    }

    public function test_office_admin_can_view_only_its_engineer_detail(): void
    {
        [$admin, $office, $engineer] = $this->office();
        [, , $otherEngineer] = $this->office();
        $project = $this->projectFor($office);
        $project->engineers()->attach($engineer->id, ['assignment_role' => 'Lead Civil Engineer']);

        $this->actingAs($admin)->getJson("/api/office/engineers/{$engineer->id}")
            ->assertOk()
            ->assertJsonPath('engineer.id', $engineer->id)
            ->assertJsonPath('engineer.active_projects_count', 1)
            ->assertJsonPath('engineer.assigned_projects.0.assignment_role', 'Lead Civil Engineer');
        $this->actingAs($admin)->getJson("/api/office/engineers/{$otherEngineer->id}")->assertNotFound();
    }

    public function test_independent_engineer_cannot_be_treated_as_an_office_team_member(): void
    {
        [$admin, $office] = $this->office();
        $independentUser = User::factory()->create(['role' => UserRole::Engineer]);
        $independent = Engineer::query()->create(['user_id' => $independentUser->id, 'full_name' => $independentUser->name, 'status' => 'active']);
        $project = $this->projectFor($office);

        $this->actingAs($admin)->getJson("/api/office/engineers/{$independent->id}")->assertNotFound();
        $this->actingAs($admin)->postJson("/api/office/projects/{$project->id}/engineers", ['engineer_id' => $independent->id])->assertNotFound();
    }

    public function test_assignment_is_scoped_stored_and_visible_in_detail(): void
    {
        [$admin, $office, $engineer] = $this->office();
        $project = $this->projectFor($office);

        $this->actingAs($admin)->postJson("/api/office/projects/{$project->id}/engineers", ['engineer_id' => $engineer->id, 'assignment_role' => 'Lead Architect'])
            ->assertCreated();
        $this->assertDatabaseHas('project_engineers', ['project_id' => $project->id, 'engineer_id' => $engineer->id, 'assignment_role' => 'Lead Architect']);
        $this->actingAs($admin)->postJson("/api/office/projects/{$project->id}/engineers", ['engineer_id' => $engineer->id])->assertConflict();
        $this->actingAs($admin)->getJson("/api/office/engineers/{$engineer->id}")
            ->assertJsonPath('engineer.active_projects_count', 1)
            ->assertJsonPath('engineer.assigned_projects.0.id', $project->id);
    }

    public function test_cross_office_roles_and_history_are_protected(): void
    {
        [$adminA, $officeA, $engineerA] = $this->office();
        [$adminB, $officeB, $engineerB] = $this->office();
        $projectA = $this->projectFor($officeA);
        $projectB = $this->projectFor($officeB);

        $this->actingAs($adminA)->postJson("/api/office/projects/{$projectA->id}/engineers", ['engineer_id' => $engineerB->id])->assertNotFound();
        $this->actingAs($adminA)->postJson("/api/office/projects/{$projectB->id}/engineers", ['engineer_id' => $engineerA->id])->assertNotFound();
        $this->actingAs(User::factory()->create(['role' => UserRole::Client]))->postJson("/api/office/projects/{$projectA->id}/engineers", ['engineer_id' => $engineerA->id])->assertForbidden();
        $this->actingAs($engineerA->user)->postJson("/api/office/projects/{$projectA->id}/engineers", ['engineer_id' => $engineerA->id])->assertForbidden();
        $this->postJson("/api/office/projects/{$projectA->id}/engineers", ['engineer_id' => $engineerA->id])->assertForbidden();

        $projectA->engineers()->attach($engineerA->id);
        $this->actingAs($adminA)->deleteJson("/api/office/projects/{$projectA->id}/engineers/{$engineerA->id}")->assertOk();
        $this->assertDatabaseMissing('project_engineers', ['project_id' => $projectA->id, 'engineer_id' => $engineerA->id]);

        $completed = $this->projectFor($officeA, ProjectStatus::Completed);
        $completed->engineers()->attach($engineerA->id);
        $this->actingAs($adminA)->deleteJson("/api/office/projects/{$completed->id}/engineers/{$engineerA->id}")->assertStatus(422);
        $this->assertDatabaseHas('project_engineers', ['project_id' => $completed->id, 'engineer_id' => $engineerA->id]);
    }
}
