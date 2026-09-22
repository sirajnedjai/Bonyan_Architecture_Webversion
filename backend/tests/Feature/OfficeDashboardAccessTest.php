<?php

namespace Tests\Feature;

use App\Enums\ProjectStatus;
use App\Enums\UserRole;
use App\Models\Contract;
use App\Models\EngineeringOffice;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeDashboardAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_office_can_only_read_its_permitted_dashboard_data(): void
    {
        $office = EngineeringOffice::factory()->create();
        $otherOffice = EngineeringOffice::factory()->create();
        $project = $this->projectForOffice($office, 'Office project');
        $otherProject = $this->projectForOffice($otherOffice, 'Other office project');

        $this->actingAs($office->user)
            ->getJson('/api/office/dashboard')
            ->assertOk()
            ->assertJsonPath('office.id', $office->id)
            ->assertJsonPath('projects.0.id', $project->id)
            ->assertJsonMissing(['id' => $otherProject->id])
            ->assertJsonMissingPath('projects.0.description')
            ->assertJsonMissingPath('projects.0.client')
            ->assertJsonMissingPath('recent_messages')
            ->assertJsonStructure([
                'office' => ['id', 'name', 'rating'],
                'metrics' => ['active_projects', 'pending_requests', 'total_revenue', 'office_rating'],
                'projects' => [['id', 'title', 'status', 'ends_at']],
                'engineers',
            ]);
    }

    public function test_dashboard_requires_an_authenticated_office_owner_with_a_linked_office(): void
    {
        $this->getJson('/api/office/dashboard')->assertUnauthorized();

        foreach ([
            User::factory()->create(['role' => UserRole::Client]),
            User::factory()->create(['role' => UserRole::Engineer]),
        ] as $user) {
            $this->actingAs($user)->getJson('/api/office/dashboard')->assertForbidden();
        }

        $officeOwnerWithoutOffice = User::factory()->create(['role' => UserRole::Office]);
        $this->actingAs($officeOwnerWithoutOffice)->getJson('/api/office/dashboard')->assertNotFound();
    }

    private function projectForOffice(EngineeringOffice $office, string $title): Project
    {
        $request = ProjectRequest::factory()->create();
        $quotation = Quotation::query()->create([
            'project_request_id' => $request->id,
            'proposer_type' => EngineeringOffice::class,
            'proposer_id' => $office->id,
            'amount' => 1000,
            'summary' => 'Office-scoped quotation.',
            'status' => 'accepted',
            'valid_until' => now()->addMonth(),
        ]);
        $project = Project::factory()->create([
            'project_request_id' => $request->id,
            'title' => $title,
            'status' => ProjectStatus::Active,
        ]);
        Contract::query()->create([
            'project_id' => $project->id,
            'quotation_id' => $quotation->id,
            'status' => 'active',
            'total_amount' => 1000,
        ]);

        return $project;
    }
}
