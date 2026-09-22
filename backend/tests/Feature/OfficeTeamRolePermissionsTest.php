<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\OfficeTeamRole;
use App\Models\Project;
use App\Models\User;
use App\Services\OfficeEngineerAccess;
use App\Support\OfficePermissions;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeTeamRolePermissionsTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0: User, 1: EngineeringOffice, 2: User, 3: Engineer} */
    private function officeEngineer(): array
    {
        $office = EngineeringOffice::factory()->create();
        $user = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = Engineer::query()->create([
            'user_id' => $user->id,
            'engineering_office_id' => $office->id,
            'full_name' => $user->name,
            'status' => 'active',
        ]);

        return [$office->user, $office, $user, $engineer];
    }

    public function test_catalog_contains_every_permission_checked_by_the_office_engineer_workspace(): void
    {
        $keys = OfficePermissions::keys();

        $this->assertSame([
            'projects.progress',
            'tasks.view_all',
            'milestones.update',
            'documents.upload',
        ], $keys);
    }

    public function test_role_creation_update_validation_and_catalog_endpoint_are_consistent(): void
    {
        [$admin, $office] = $this->officeEngineer();
        $payload = ['name' => '  Lead   Engineer  ', 'permissions' => ['projects.progress', 'projects.progress', 'documents.upload']];

        $created = $this->actingAs($admin)->postJson('/api/office/team-roles', $payload)
            ->assertCreated()
            ->assertJsonPath('role.name', 'Lead Engineer')
            ->assertJsonPath('role.permissions', ['projects.progress', 'documents.upload']);
        $roleId = $created->json('role.id');

        $this->actingAs($admin)->postJson('/api/office/team-roles', ['name' => '   ', 'permissions' => ['projects.progress']])->assertUnprocessable();
        $this->actingAs($admin)->postJson('/api/office/team-roles', ['name' => 'Lead Engineer', 'permissions' => ['projects.progress']])->assertUnprocessable();
        $this->actingAs($admin)->postJson('/api/office/team-roles', ['name' => 'Unknown', 'permissions' => ['admin.everything']])->assertUnprocessable();
        $this->actingAs($admin)->putJson("/api/office/team-roles/{$roleId}", ['permissions' => ['tasks.view_all', 'invalid.permission']])->assertUnprocessable();
        $this->actingAs($admin)->putJson("/api/office/team-roles/{$roleId}", ['permissions' => ['tasks.view_all', 'tasks.view_all']])
            ->assertOk()
            ->assertJsonPath('role.permissions', ['tasks.view_all']);
        $this->actingAs($admin)->getJson('/api/office/team-permissions')
            ->assertOk()
            ->assertJsonPath('permissions.0.group', 'Projects')
            ->assertJsonPath('permissions.0.permissions.0.key', 'projects.progress');

        $other = EngineeringOffice::factory()->create();
        $this->actingAs($other->user)->postJson('/api/office/team-roles', ['name' => 'Lead Engineer', 'permissions' => ['projects.progress']])->assertCreated();
        $this->assertDatabaseHas('office_team_roles', ['engineering_office_id' => $office->id, 'name' => 'Lead Engineer']);
    }

    public function test_assignment_is_limited_to_engineers_in_the_current_office_and_is_idempotent(): void
    {
        [$admin, $office, $engineerUser] = $this->officeEngineer();
        $role = OfficeTeamRole::create(['engineering_office_id' => $office->id, 'name' => 'Supervisor', 'permissions' => ['tasks.view_all']]);

        $this->actingAs($admin)->postJson("/api/office/team-roles/{$role->id}/users", ['user_id' => $engineerUser->id])->assertOk();
        $this->actingAs($admin)->postJson("/api/office/team-roles/{$role->id}/users", ['user_id' => $engineerUser->id])->assertOk();
        $this->assertDatabaseCount('office_team_role_user', 1);

        $client = User::factory()->create(['role' => UserRole::Client]);
        $independent = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $independent->id, 'full_name' => $independent->name, 'status' => 'active']);
        [$otherAdmin, , $otherEngineer] = $this->officeEngineer();

        $this->actingAs($admin)->postJson("/api/office/team-roles/{$role->id}/users", ['user_id' => $client->id])->assertUnprocessable();
        $this->actingAs($admin)->postJson("/api/office/team-roles/{$role->id}/users", ['user_id' => $independent->id])->assertUnprocessable();
        $this->actingAs($admin)->postJson("/api/office/team-roles/{$role->id}/users", ['user_id' => $otherEngineer->id])->assertUnprocessable();
        $this->actingAs($admin)->postJson("/api/office/team-roles/{$role->id}/users", ['user_id' => $admin->id])->assertUnprocessable();
        $this->actingAs($otherAdmin)->postJson("/api/office/team-roles/{$role->id}/users", ['user_id' => $engineerUser->id])->assertNotFound();
    }

    public function test_active_roles_are_additive_and_unknown_values_do_not_grant_permissions(): void
    {
        [$admin, $office, $user, $engineer] = $this->officeEngineer();
        $first = OfficeTeamRole::create(['engineering_office_id' => $office->id, 'name' => 'Project Lead', 'permissions' => ['projects.progress', 'projects.progress', 'projects.edit', 'unknown.permission']]);
        $second = OfficeTeamRole::create(['engineering_office_id' => $office->id, 'name' => 'Document Controller', 'permissions' => ['documents.upload']]);
        $inactive = OfficeTeamRole::create(['engineering_office_id' => $office->id, 'name' => 'Inactive', 'permissions' => ['tasks.view_all'], 'is_active' => false]);
        $first->users()->attach($user->id);
        $second->users()->attach($user->id);
        $inactive->users()->attach($user->id);

        $permissions = app(OfficeEngineerAccess::class)->permissions($user, $engineer);
        $this->assertSame(['projects.progress', 'documents.upload'], $permissions);
        $this->assertFalse(app(OfficeEngineerAccess::class)->allows($user, $engineer, 'tasks.view_all'));

        $other = EngineeringOffice::factory()->create();
        $foreign = OfficeTeamRole::create(['engineering_office_id' => $other->id, 'name' => 'Foreign', 'permissions' => ['milestones.update']]);
        $foreign->users()->attach($user->id);
        $this->assertFalse(app(OfficeEngineerAccess::class)->allows($user, $engineer, 'milestones.update'));

        $ownerProfile = Engineer::query()->create(['user_id' => $admin->id, 'engineering_office_id' => $office->id, 'full_name' => $admin->name, 'status' => 'active']);
        $this->assertSame(['*'], app(OfficeEngineerAccess::class)->permissions($admin, $ownerProfile));
    }

    public function test_office_admin_can_detach_only_its_engineer_without_affecting_membership_other_roles_or_projects(): void
    {
        [$admin, $office, $user, $engineer] = $this->officeEngineer();
        $progressRole = OfficeTeamRole::create(['engineering_office_id' => $office->id, 'name' => 'Progress', 'permissions' => ['projects.progress']]);
        $documentRole = OfficeTeamRole::create(['engineering_office_id' => $office->id, 'name' => 'Documents', 'permissions' => ['documents.upload']]);
        $progressRole->users()->attach($user->id);
        $documentRole->users()->attach($user->id);
        $project = Project::factory()->create();
        $project->engineers()->attach($engineer->id);

        $this->actingAs($admin)->deleteJson("/api/office/team-roles/{$progressRole->id}/users/{$user->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Role removed from engineer.');

        $this->assertDatabaseMissing('office_team_role_user', ['office_team_role_id' => $progressRole->id, 'user_id' => $user->id]);
        $this->assertDatabaseHas('office_team_role_user', ['office_team_role_id' => $documentRole->id, 'user_id' => $user->id]);
        $this->assertDatabaseHas('engineers', ['id' => $engineer->id, 'engineering_office_id' => $office->id]);
        $this->assertDatabaseHas('project_engineers', ['project_id' => $project->id, 'engineer_id' => $engineer->id]);
        $this->assertFalse(app(OfficeEngineerAccess::class)->allows($user, $engineer, 'projects.progress'));
        $this->assertTrue(app(OfficeEngineerAccess::class)->allows($user, $engineer, 'documents.upload'));
        $this->actingAs($admin)->deleteJson("/api/office/team-roles/{$progressRole->id}/users/{$user->id}")->assertNotFound();
    }

    public function test_role_detach_is_scoped_to_current_office_engineers(): void
    {
        [$admin, $office, $user] = $this->officeEngineer();
        $role = OfficeTeamRole::create(['engineering_office_id' => $office->id, 'name' => 'Role', 'permissions' => ['tasks.view_all']]);
        $role->users()->attach($user->id);
        [$otherAdmin, , $otherUser] = $this->officeEngineer();
        $client = User::factory()->create(['role' => UserRole::Client]);
        $independent = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $independent->id, 'full_name' => $independent->name, 'status' => 'active']);

        $this->actingAs($otherAdmin)->deleteJson("/api/office/team-roles/{$role->id}/users/{$user->id}")->assertNotFound();
        $this->actingAs($admin)->deleteJson("/api/office/team-roles/{$role->id}/users/{$client->id}")->assertUnprocessable();
        $this->actingAs($admin)->deleteJson("/api/office/team-roles/{$role->id}/users/{$independent->id}")->assertUnprocessable();
        $this->actingAs($admin)->deleteJson("/api/office/team-roles/{$role->id}/users/{$otherUser->id}")->assertUnprocessable();
        $this->actingAs($user)->deleteJson("/api/office/team-roles/{$role->id}/users/{$user->id}")->assertForbidden();
        $this->deleteJson("/api/office/team-roles/{$role->id}/users/{$user->id}")->assertForbidden();
    }
}
