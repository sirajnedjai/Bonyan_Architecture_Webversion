<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Conversation;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\Notification;
use App\Models\OfficeCalendarEvent;
use App\Models\OfficeDocument;
use App\Models\OfficeTeamRole;
use App\Models\Project;
use App\Models\ProjectMilestone;
use App\Models\ProjectTask;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class OfficeEngineerWorkspaceAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0:User,1:Engineer,2:EngineeringOffice,3:Project} */
    private function workspace(array $permissions = []): array
    {
        $office = EngineeringOffice::factory()->create();
        $user = User::factory()->create(['role' => UserRole::Engineer, 'password' => Hash::make('CurrentPassword123!')]);
        $engineer = Engineer::query()->create(['user_id' => $user->id, 'engineering_office_id' => $office->id, 'full_name' => $user->name, 'status' => 'active']);
        $project = Project::factory()->create();
        $quotation = \App\Models\Quotation::factory()->create(['project_request_id' => $project->project_request_id, 'proposer_type' => EngineeringOffice::class, 'proposer_id' => $office->id]);
        \App\Models\Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $quotation->id]);
        $project->engineers()->attach($engineer->id, ['assignment_role' => 'lead']);
        if ($permissions) {
            $role = OfficeTeamRole::create(['engineering_office_id' => $office->id, 'name' => 'Engineer', 'permissions' => $permissions, 'is_active' => true]);
            $role->users()->attach($user->id);
        }

        return [$user, $engineer, $office, $project];
    }

    public function test_workspace_access_rejects_non_office_engineer_states(): void
    {
        $independent = User::factory()->create(['role' => UserRole::Engineer]);
        IndependentEngineer::factory()->create(['user_id' => $independent->id]);
        $unresolved = User::factory()->create(['role' => UserRole::Engineer]);
        $inactive = $this->workspace()[0];
        $inactive->engineerProfile->update(['status' => 'suspended']);
        foreach ([$independent, $unresolved, User::factory()->create(['role' => UserRole::Client]), User::factory()->create(['role' => UserRole::Office]), User::factory()->create(['role' => UserRole::Admin]), $inactive] as $user) {
            $this->actingAs($user)->getJson('/api/engineer/office/dashboard')->assertForbidden();
        }
    }

    public function test_assigned_projects_tasks_and_cross_office_records_are_isolated(): void
    {
        [$a,$engineerA,$officeA,$projectA] = $this->workspace();
        [$b,$engineerB,$officeB,$projectB] = $this->workspace();
        $taskA = ProjectTask::create(['project_id' => $projectA->id, 'assigned_engineer_id' => $engineerA->id, 'title' => 'A task']);
        $taskB = ProjectTask::create(['project_id' => $projectB->id, 'assigned_engineer_id' => $engineerB->id, 'title' => 'B task']);
        $this->actingAs($a)->getJson('/api/engineer/office/projects')->assertOk()
            ->assertJsonPath('projects.data.0.id', $projectA->id)
            ->assertJsonMissingPath('projects.data.0.client.email')
            ->assertJsonMissingPath('projects.data.0.client_id')
            ->assertJsonMissingPath('projects.data.0.engineering_office_id');
        $this->actingAs($a)->getJson("/api/engineer/office/projects/{$projectB->id}")->assertNotFound();
        $this->actingAs($a)->getJson("/api/engineer/office/tasks/{$taskA->id}")->assertOk()
            ->assertJsonMissingPath('task.assigned_engineer_id')
            ->assertJsonMissingPath('task.project_id');
        $this->actingAs($a)->getJson("/api/engineer/office/tasks/{$taskB->id}")->assertNotFound();
        $this->actingAs($a)->putJson("/api/engineer/office/tasks/{$taskB->id}", ['status' => 'in_progress'])->assertNotFound();
    }

    public function test_task_mutations_validate_transition_and_persist_activity(): void
    {
        [$user,$engineer,, $project] = $this->workspace();
        $task = ProjectTask::create(['project_id' => $project->id, 'assigned_engineer_id' => $engineer->id, 'title' => 'Task', 'status' => 'todo', 'progress' => 0]);
        $this->actingAs($user)->putJson("/api/engineer/office/tasks/{$task->id}", ['status' => 'completed'])->assertStatus(422);
        $this->actingAs($user)->putJson("/api/engineer/office/tasks/{$task->id}", ['status' => 'in_progress', 'progress' => 45])->assertOk();
        $this->assertDatabaseHas('project_tasks', ['id' => $task->id, 'status' => 'in_progress', 'progress' => 45]);
        $this->assertDatabaseHas('project_activities', ['project_id' => $project->id, 'actor_id' => $user->id, 'type' => 'task_update']);
        $this->actingAs($user)->putJson("/api/engineer/office/tasks/{$task->id}", ['progress' => 101])->assertUnprocessable();
    }

    public function test_unassignment_removes_project_tasks_from_dashboard_and_calendar(): void
    {
        [$user, $engineer, , $project] = $this->workspace();
        ProjectTask::create(['project_id' => $project->id, 'assigned_engineer_id' => $engineer->id, 'title' => 'Private project task', 'due_at' => now()->subDay()]);
        $this->actingAs($user)->getJson('/api/engineer/office/dashboard')->assertOk()->assertJsonCount(1, 'tasks');
        $project->engineers()->detach($engineer->id);
        $this->actingAs($user)->getJson('/api/engineer/office/dashboard')->assertOk()->assertJsonCount(0, 'tasks')->assertJsonPath('overdue_tasks', 0);
        $this->actingAs($user)->getJson('/api/engineer/office/calendar')->assertOk()->assertJsonCount(0, 'tasks');
    }

    public function test_project_details_respect_task_visibility_permission(): void
    {
        [$user, $engineer, $office, $project] = $this->workspace();
        $other = User::factory()->create(['role' => UserRole::Engineer]);
        $otherEngineer = Engineer::create(['user_id' => $other->id, 'engineering_office_id' => $office->id, 'full_name' => $other->name, 'status' => 'active']);
        ProjectTask::create(['project_id' => $project->id, 'assigned_engineer_id' => $engineer->id, 'title' => 'My task']);
        ProjectTask::create(['project_id' => $project->id, 'assigned_engineer_id' => $otherEngineer->id, 'title' => 'Another engineer task']);
        $this->actingAs($user)->getJson("/api/engineer/office/projects/{$project->id}")->assertOk()->assertJsonCount(1, 'project.tasks')->assertJsonMissing(['title' => 'Another engineer task']);
        $role = OfficeTeamRole::create(['engineering_office_id' => $office->id, 'name' => 'Task viewer', 'permissions' => ['tasks.view_all'], 'is_active' => true]);
        $role->users()->attach($user->id);
        $this->actingAs($user)->getJson("/api/engineer/office/projects/{$project->id}")->assertOk()->assertJsonCount(2, 'project.tasks');
    }

    public function test_dashboard_counts_all_assigned_projects_even_when_preview_is_limited(): void
    {
        [$user, $engineer, $office] = $this->workspace();
        for ($i = 0; $i < 6; $i++) {
            $project = Project::factory()->create();
            $quotation = \App\Models\Quotation::factory()->create(['project_request_id' => $project->project_request_id, 'proposer_type' => EngineeringOffice::class, 'proposer_id' => $office->id]);
            \App\Models\Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $quotation->id]);
            $project->engineers()->attach($engineer->id);
        }
        $this->actingAs($user)->getJson('/api/engineer/office/dashboard')->assertOk()
            ->assertJsonCount(6, 'projects')->assertJsonPath('assigned_projects_count', 7);
    }

    public function test_project_and_milestone_updates_require_permissions_and_persist(): void
    {
        [$plain,,, $project] = $this->workspace();
        $this->actingAs($plain)->putJson("/api/engineer/office/projects/{$project->id}/progress", ['progress' => 60])->assertForbidden();
        [$user,,,$project] = $this->workspace(['projects.progress', 'milestones.update']);
        $milestone = ProjectMilestone::create(['project_id' => $project->id, 'title' => 'Review']);
        $this->actingAs($user)->putJson("/api/engineer/office/projects/{$project->id}/progress", ['progress' => 60, 'note' => 'On schedule'])->assertOk();
        $this->assertDatabaseHas('projects', ['id' => $project->id, 'progress' => 60]);
        $this->assertDatabaseHas('project_activities', ['project_id' => $project->id, 'actor_id' => $user->id, 'type' => 'progress_update']);
        $this->actingAs($user)->putJson("/api/engineer/office/milestones/{$milestone->id}", ['progress' => 50, 'status' => 'in_progress'])->assertOk();
        $this->assertDatabaseHas('project_milestones', ['id' => $milestone->id, 'progress' => 50]);
    }

    public function test_messages_notifications_and_documents_enforce_ownership(): void
    {
        [$a,$ea,$officeA,$projectA] = $this->workspace(['documents.upload']);
        [$b,$eb,$officeB,$projectB] = $this->workspace();
        $conversation = Conversation::create(['subject' => 'A only']);
        $conversation->participants()->attach($a->id);
        $other = Conversation::create(['subject' => 'B only']);
        $other->participants()->attach($b->id);
        $this->actingAs($a)->postJson("/api/engineer/office/messages/{$conversation->id}", ['body' => 'Update'])->assertCreated()
            ->assertJsonMissingPath('message.sender.id')
            ->assertJsonMissingPath('message.sender_id');
        $this->assertDatabaseHas('messages', ['conversation_id' => $conversation->id, 'sender_id' => $a->id, 'body' => 'Update']);
        $this->actingAs($a)->getJson("/api/engineer/office/messages/{$other->id}")->assertNotFound();
        $mine = Notification::factory()->create(['user_id' => $a->id]);
        $theirs = Notification::factory()->create(['user_id' => $b->id]);
        $this->actingAs($a)->getJson('/api/engineer/office/notifications')->assertOk()
            ->assertJsonPath('notifications.data.0.id', $mine->id)
            ->assertJsonMissingPath('notifications.data.0.data')
            ->assertJsonMissingPath('notifications.data.0.user_id');
        $this->actingAs($a)->putJson("/api/engineer/office/notifications/{$mine->id}/read")->assertOk();
        $this->assertNotNull($mine->fresh()->read_at);
        $this->actingAs($a)->putJson("/api/engineer/office/notifications/{$theirs->id}/read")->assertNotFound();
        Storage::fake('local');
        $doc = OfficeDocument::create(['engineering_office_id' => $officeA->id, 'project_id' => $projectA->id, 'uploaded_by' => $a->id, 'category' => 'technical', 'disk' => 'local', 'path' => 'office-documents/a.pdf', 'original_name' => 'a.pdf', 'mime_type' => 'application/pdf', 'size' => 1]);
        Storage::disk('local')->put($doc->path, 'file');
        $this->actingAs($a)->getJson("/api/engineer/office/documents/{$doc->id}")->assertOk()
            ->assertJsonMissingPath('document.path')
            ->assertJsonMissingPath('document.disk')
            ->assertJsonMissingPath('document.uploaded_by_id')
            ->assertJsonMissingPath('document.engineering_office_id');
        $this->actingAs($a)->get("/api/engineer/office/documents/{$doc->id}/download")->assertOk();
        $this->actingAs($b)->getJson("/api/engineer/office/documents/{$doc->id}")->assertNotFound();
        $this->actingAs($a)->postJson('/api/engineer/office/documents', ['project_id' => $projectA->id, 'category' => 'technical', 'file' => UploadedFile::fake()->create('drawing.pdf', 20, 'application/pdf')])->assertCreated();
        $this->assertDatabaseCount('office_documents', 2);
        $this->actingAs($a)->postJson('/api/engineer/office/documents', ['project_id' => $projectA->id, 'file' => UploadedFile::fake()->create('bad.exe', 20, 'application/x-msdownload')])->assertUnprocessable();
    }

    public function test_calendar_is_scoped_to_engineers_office_and_assigned_projects(): void
    {
        [$a,, $officeA,$projectA] = $this->workspace();
        [,,$officeB,$projectB] = $this->workspace();
        $eventA = OfficeCalendarEvent::create(['engineering_office_id' => $officeA->id, 'project_id' => $projectA->id, 'created_by' => $officeA->user_id, 'title' => 'A inspection', 'type' => 'inspection', 'starts_at' => now()->addDay()]);
        $eventB = OfficeCalendarEvent::create(['engineering_office_id' => $officeB->id, 'project_id' => $projectB->id, 'created_by' => $officeB->user_id, 'title' => 'B inspection', 'type' => 'inspection', 'starts_at' => now()->addDay()]);
        $this->actingAs($a)->getJson('/api/engineer/office/calendar')->assertOk()->assertJsonFragment(['id' => $eventA->id])->assertJsonMissing(['id' => $eventB->id])
            ->assertJsonMissingPath('events.data.0.engineering_office_id')
            ->assertJsonMissingPath('events.data.0.created_by');
    }

    public function test_profile_settings_and_password_are_personal_and_persisted(): void
    {
        [$user,$engineer,$office,$project] = $this->workspace();
        $this->actingAs($user)->putJson('/api/engineer/office/profile', ['name' => 'Changed', 'specialization' => 'Structural', 'role' => 'admin', 'engineering_office_id' => 999])->assertOk();
        $this->assertDatabaseHas('users', ['id' => $user->id, 'name' => 'Changed', 'role' => UserRole::Engineer->value]);
        $this->assertDatabaseHas('engineers', ['id' => $engineer->id, 'engineering_office_id' => $office->id, 'specialization' => 'Structural']);
        $this->actingAs($user)->getJson('/api/engineer/office/profile')->assertOk()
            ->assertJsonMissingPath('profile.engineering_office_id')
            ->assertJsonMissingPath('profile.user_id')
            ->assertJsonMissingPath('profile.avatar_path');
        $this->actingAs($user)->putJson('/api/engineer/office/settings', ['timezone' => 'Africa/Algiers', 'locale' => 'fr'])->assertOk();
        $this->assertDatabaseHas('engineer_settings', ['user_id' => $user->id, 'timezone' => 'Africa/Algiers']);
        $this->actingAs($user)->putJson('/api/engineer/office/security/password', ['current_password' => 'wrong', 'password' => 'AnotherPassword123!', 'password_confirmation' => 'AnotherPassword123!'])->assertUnprocessable();
        $this->actingAs($user)->putJson('/api/engineer/office/security/password', ['current_password' => 'CurrentPassword123!', 'password' => 'AnotherPassword123!', 'password_confirmation' => 'AnotherPassword123!'])->assertOk();
        $this->assertTrue(Hash::check('AnotherPassword123!', $user->fresh()->password));
        $this->actingAs($user)->getJson('/api/engineer/office/settings')->assertOk()
            ->assertJsonMissingPath('settings.user_id')
            ->assertJsonMissingPath('settings.notifications');
        $this->actingAs($user)->getJson('/api/engineer/office/security')->assertOk()
            ->assertJsonMissingPath('sessions.0.id')
            ->assertJsonMissingPath('sessions.0.payload');
        $this->actingAs($user)->deleteJson("/api/engineer/office/projects/{$project->id}")->assertMethodNotAllowed();
        $this->actingAs($user)->deleteJson('/api/engineer/office/tasks/999')->assertMethodNotAllowed();
        $this->actingAs($user)->putJson('/api/office/settings', ['timezone' => 'UTC'])->assertForbidden();
    }
}
