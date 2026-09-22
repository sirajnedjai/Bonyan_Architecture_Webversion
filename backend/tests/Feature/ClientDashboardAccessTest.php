<?php

namespace Tests\Feature;

use App\Enums\ContractStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Contract;
use App\Models\Project;
use App\Models\ProjectActivity;
use App\Models\ProjectMilestone;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\SupportTicket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientDashboardAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_client_can_only_read_its_own_dashboard_records(): void
    {
        $client = Client::factory()->create();
        $otherClient = Client::factory()->create();
        $ownRequest = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $otherRequest = ProjectRequest::factory()->create(['client_id' => $otherClient->id]);

        $this->actingAs($client->user)
            ->getJson('/api/client/dashboard')
            ->assertOk()
            ->assertJsonPath('client.id', $client->id)
            ->assertJsonPath('requests.0.id', $ownRequest->id)
            ->assertJsonMissing(['id' => $otherRequest->id]);
    }

    public function test_client_dashboard_rejects_unauthenticated_and_non_client_users(): void
    {
        $this->getJson('/api/client/dashboard')->assertUnauthorized();

        foreach ([UserRole::Office, UserRole::Engineer] as $role) {
            $this->actingAs(User::factory()->create(['role' => $role]))
                ->getJson('/api/client/dashboard')
                ->assertForbidden();
        }
    }

    public function test_client_dashboard_returns_only_real_client_owned_overview_data(): void
    {
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id, 'title' => 'Client residence']);
        $project = Project::factory()->create([
            'client_id' => $client->id,
            'project_request_id' => $request->id,
            'title' => 'Client residence',
            'status' => ProjectStatus::Active,
            'progress' => 65,
            'ends_at' => now()->addMonth(),
        ]);
        $quotation = Quotation::factory()->create([
            'project_request_id' => $request->id,
            'status' => QuotationStatus::Submitted,
            'submitted_at' => now()->subHour(),
        ]);
        Contract::factory()->create([
            'project_id' => $project->id,
            'quotation_id' => $quotation->id,
            'status' => ContractStatus::Pending,
        ]);
        ProjectMilestone::query()->create(['project_id' => $project->id, 'title' => 'Drawing review', 'due_at' => now()->addWeek()]);
        ProjectActivity::query()->create(['project_id' => $project->id, 'actor_id' => $client->user_id, 'type' => 'progress_update', 'note' => 'Progress updated']);
        SupportTicket::query()->create(['client_id' => $client->id, 'subject' => 'Need help', 'body' => 'Please assist', 'status' => 'open', 'priority' => 'normal']);

        $this->actingAs($client->user)
            ->getJson('/api/client/dashboard')
            ->assertOk()
            ->assertJsonPath('metrics.total_projects', 1)
            ->assertJsonPath('metrics.active_projects', 1)
            ->assertJsonPath('metrics.pending_requests', 0)
            ->assertJsonPath('metrics.proposals_received', 1)
            ->assertJsonPath('metrics.active_contracts', 0)
            ->assertJsonPath('metrics.open_support_tickets', 1)
            ->assertJsonPath('active_projects.0.id', $project->id)
            ->assertJsonPath('active_projects.0.progress', 65)
            ->assertJsonPath('active_projects.0.next_milestone.title', 'Drawing review')
            ->assertJsonPath('contracts_requiring_attention.0.project', 'Client residence')
            ->assertJsonPath('upcoming.0.title', 'Drawing review')
            ->assertJsonPath('recent_activity.0.description', 'Progress updated');
    }
}
