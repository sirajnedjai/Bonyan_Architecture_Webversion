<?php

namespace Tests\Feature;

use App\Enums\ContractStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Contract;
use App\Models\IndependentEngineer;
use App\Models\Project;
use App\Models\ProjectActivity;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class IndependentEngineerProjectsTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0: User, 1: IndependentEngineer} */
    private function engineer(): array
    {
        $user = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = IndependentEngineer::factory()->create([
            'user_id' => $user->id,
            'status' => 'active',
            'is_verified' => true,
            'verification_status' => 'approved',
        ]);

        return [$user, $engineer];
    }

    /** @return array{0: Project, 1: Contract} */
    private function projectFor(IndependentEngineer $engineer, ProjectStatus $status = ProjectStatus::Pending): array
    {
        $client = Client::factory()->create(['phone' => '0550000000', 'address' => 'Private address']);
        $request = ProjectRequest::factory()->create(['client_id' => $client->id, 'title' => 'Villa structural design']);
        $quotation = Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => IndependentEngineer::class,
            'proposer_id' => $engineer->id,
            'status' => QuotationStatus::Accepted,
            'amount' => '250000.00',
            'timeline_days' => 30,
        ]);
        $project = Project::factory()->create(['project_request_id' => $request->id, 'client_id' => $client->id, 'status' => $status, 'title' => 'Villa structural design']);
        $contract = Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $quotation->id, 'status' => $status === ProjectStatus::Pending ? ContractStatus::Pending : ContractStatus::Active, 'total_amount' => '250000.00']);

        return [$project, $contract];
    }

    public function test_projects_are_safe_paginated_searchable_and_owned(): void
    {
        [$user, $engineer] = $this->engineer();
        [$project] = $this->projectFor($engineer, ProjectStatus::Active);
        [$otherUser, $otherEngineer] = $this->engineer();
        [$other] = $this->projectFor($otherEngineer);

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/projects?search=Villa&status=active')
            ->assertOk()
            ->assertJsonPath('currency', 'DZD')
            ->assertJsonPath('projects.per_page', 20)
            ->assertJsonPath('projects.data.0.id', $project->id)
            ->assertJsonPath('projects.data.0.client.name', $project->client->user->name);
        $response->assertJsonMissing(['email' => $project->client->user->email, 'phone' => '0550000000', 'address' => 'Private address', 'id' => $other->id]);
        $this->actingAs($user)->getJson('/api/engineer/independent/projects?status=bad')->assertUnprocessable();
        $this->actingAs($user)->getJson('/api/engineer/independent/projects/'.$other->id)->assertNotFound();
        $this->actingAs($otherUser)->getJson('/api/engineer/independent/projects/'.$project->id)->assertNotFound();
    }

    public function test_detail_is_safe_and_lifecycle_and_progress_remain_consistent(): void
    {
        [$user, $engineer] = $this->engineer();
        [$project, $contract] = $this->projectFor($engineer);
        foreach (range(1, 12) as $index) {
            ProjectActivity::query()->create([
                'project_id' => $project->id,
                'actor_id' => $user->id,
                'type' => 'progress_update',
                'metadata' => ['progress' => $index],
            ]);
        }

        $detail = $this->actingAs($user)->getJson('/api/engineer/independent/projects/'.$project->id)
            ->assertOk()
            ->assertJsonPath('currency', 'DZD')
            ->assertJsonPath('project.proposal.status', 'accepted')
            ->assertJsonPath('project.contract.total_amount', '250000.00')
            ->assertJsonPath('project.allowed_transitions.0', 'active');
        $detail->assertJsonMissing(['email' => $project->client->user->email, 'invoice' => [], 'tasks' => [], 'messages' => []]);
        $this->assertCount(10, $detail->json('recent_activity'));

        $this->actingAs($user)->patchJson('/api/engineer/independent/projects/'.$project->id.'/status', ['status' => 'active'])->assertOk()->assertJsonPath('project.status', 'active');
        $this->assertDatabaseHas('contracts', ['id' => $contract->id, 'status' => ContractStatus::Active->value]);
        $this->actingAs($user)->putJson('/api/engineer/independent/projects/'.$project->id.'/progress', ['progress' => 100, 'note' => 'Delivered'])->assertOk()->assertJsonPath('project.status', 'active');
        $this->actingAs($user)->patchJson('/api/engineer/independent/projects/'.$project->id.'/status', ['status' => 'completed'])->assertOk()->assertJsonPath('project.progress', 100);
        $this->assertDatabaseHas('contracts', ['id' => $contract->id, 'status' => ContractStatus::Completed->value]);
        $this->actingAs($user)->putJson('/api/engineer/independent/projects/'.$project->id.'/progress', ['progress' => 20])->assertUnprocessable();
        $this->actingAs($user)->patchJson('/api/engineer/independent/projects/'.$project->id.'/status', ['status' => 'active'])->assertUnprocessable();
    }
}
