<?php

namespace Tests\Feature;

use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Contract;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class IndependentEngineerClientsTest extends TestCase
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

    private function awardedProject(IndependentEngineer $engineer, Client $client, ProjectStatus $status = ProjectStatus::Active, array $attributes = []): Project
    {
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $quotation = Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => IndependentEngineer::class,
            'proposer_id' => $engineer->id,
            'status' => QuotationStatus::Accepted,
        ]);
        $project = Project::factory()->create([
            'project_request_id' => $request->id,
            'client_id' => $client->id,
            'category_id' => $request->category_id,
            'status' => $status,
            'title' => $attributes['title'] ?? 'Awarded client project',
            'updated_at' => $attributes['updated_at'] ?? now(),
        ]);
        Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $quotation->id]);

        return $project;
    }

    public function test_clients_are_contract_scoped_safe_searchable_and_ordered(): void
    {
        [$user, $engineer] = $this->engineer();
        $visible = Client::factory()->create(['company_name' => 'Atlas Structures', 'phone' => '0550000000', 'address' => 'Private address']);
        $visible->user->update(['name' => 'Amina Atlas', 'email' => 'amina@example.test', 'phone' => '0660000000', 'location' => 'Algiers']);
        $older = $this->awardedProject($engineer, $visible, ProjectStatus::Completed, ['updated_at' => now()->subDays(2)]);
        $newer = $this->awardedProject($engineer, $visible, ProjectStatus::OnHold, ['updated_at' => now()->subDay()]);
        $otherClient = Client::factory()->create();
        $this->awardedProject($engineer, $otherClient, ProjectStatus::Active, ['updated_at' => now()->subHours(2)]);

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/clients?search=Atlas')
            ->assertOk()
            ->assertJsonPath('clients.per_page', 20)
            ->assertJsonPath('clients.data.0.id', $visible->id)
            ->assertJsonPath('clients.data.0.name', 'Amina Atlas')
            ->assertJsonPath('clients.data.0.company_name', 'Atlas Structures')
            ->assertJsonPath('clients.data.0.location', 'Algiers')
            ->assertJsonPath('clients.data.0.projects_count', 2)
            ->assertJsonPath('clients.data.0.active_projects_count', 1)
            ->assertJsonPath('clients.data.0.completed_projects_count', 1);
        $response->assertJsonMissing(['email' => 'amina@example.test', 'phone' => '0660000000', 'address' => 'Private address', 'role' => 'client', 'user_id' => $visible->user_id]);
        foreach (['email', 'phone', 'address', 'user_id', 'role', 'email_verified_at', 'avatar_path', 'is_verified', 'created_at', 'updated_at'] as $field) {
            $response->assertJsonMissingPath('clients.data.0.'.$field);
        }
        $this->assertNotNull($response->json('clients.data.0.last_project_activity_at'));

        $this->actingAs($user)->getJson('/api/engineer/independent/clients?search=Structures')
            ->assertOk()->assertJsonPath('clients.total', 1);
        $this->actingAs($user)->getJson('/api/engineer/independent/clients?search=amina@example.test')
            ->assertOk()->assertJsonPath('clients.total', 0);

        $detail = $this->actingAs($user)->getJson('/api/engineer/independent/clients/'.$visible->id)
            ->assertOk()
            ->assertJsonPath('client.id', $visible->id)
            ->assertJsonPath('summary.projects_count', 2)
            ->assertJsonPath('summary.active_projects_count', 1)
            ->assertJsonPath('summary.completed_projects_count', 1)
            ->assertJsonPath('projects.per_page', 12)
            ->assertJsonPath('projects.data.0.id', $newer->id)
            ->assertJsonPath('projects.data.1.id', $older->id);
        $detail->assertJsonMissing(['email' => 'amina@example.test', 'phone' => '0660000000', 'address' => 'Private address', 'role' => 'client', 'user_id' => $visible->user_id]);
        foreach (['email', 'phone', 'address', 'user_id', 'role', 'email_verified_at', 'avatar_path', 'is_verified', 'created_at', 'updated_at'] as $field) {
            $detail->assertJsonMissingPath('client.'.$field);
        }
        $this->assertSame($visible->id, $detail->json('projects.data.0.client.id'));
    }

    public function test_unawarded_proposals_never_create_a_client_relationship(): void
    {
        [$user, $engineer] = $this->engineer();
        foreach ([QuotationStatus::Draft, QuotationStatus::Submitted, QuotationStatus::Rejected, QuotationStatus::Expired] as $status) {
            $client = Client::factory()->create();
            $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
            Quotation::factory()->create([
                'project_request_id' => $request->id,
                'proposer_type' => IndependentEngineer::class,
                'proposer_id' => $engineer->id,
                'status' => $status,
            ]);
            $this->actingAs($user)->getJson('/api/engineer/independent/clients/'.$client->id)->assertNotFound();
        }

        $this->actingAs($user)->getJson('/api/engineer/independent/clients')->assertOk()->assertJsonPath('clients.total', 0);
    }

    public function test_completed_and_cancelled_clients_remain_visible_and_shared_history_is_isolated(): void
    {
        [$userA, $engineerA] = $this->engineer();
        [$userB, $engineerB] = $this->engineer();
        $shared = Client::factory()->create();
        $a = $this->awardedProject($engineerA, $shared, ProjectStatus::Cancelled, ['title' => 'Engineer A cancelled project']);
        $b = $this->awardedProject($engineerB, $shared, ProjectStatus::Completed, ['title' => 'Engineer B completed project']);

        $aDetail = $this->actingAs($userA)->getJson('/api/engineer/independent/clients/'.$shared->id)
            ->assertOk()
            ->assertJsonPath('summary.projects_count', 1)
            ->assertJsonPath('summary.active_projects_count', 0)
            ->assertJsonPath('summary.completed_projects_count', 0)
            ->assertJsonPath('projects.data.0.id', $a->id);
        $aDetail->assertJsonMissing(['id' => $b->id]);

        $this->actingAs($userB)->getJson('/api/engineer/independent/clients/'.$shared->id)
            ->assertOk()
            ->assertJsonPath('summary.projects_count', 1)
            ->assertJsonPath('summary.completed_projects_count', 1)
            ->assertJsonPath('projects.data.0.id', $b->id);

        $aOnly = Client::factory()->create();
        $this->awardedProject($engineerA, $aOnly);
        $this->actingAs($userB)->getJson('/api/engineer/independent/clients/'.$aOnly->id)->assertNotFound();
    }

    public function test_clients_paginate_and_reject_other_workspaces_and_unauthenticated_users(): void
    {
        [$user, $engineer] = $this->engineer();
        $mostRecentClientId = null;
        foreach (range(1, 21) as $index) {
            $client = Client::factory()->create();
            $this->awardedProject($engineer, $client, ProjectStatus::Active, ['title' => "Client {$index}", 'updated_at' => now()->subMinutes($index)]);
            if ($index === 1) {
                $mostRecentClientId = $client->id;
            }
        }
        $this->actingAs($user)->getJson('/api/engineer/independent/clients')
            ->assertOk()->assertJsonPath('clients.data.0.id', $mostRecentClientId);
        $this->actingAs($user)->getJson('/api/engineer/independent/clients?page=2')
            ->assertOk()->assertJsonPath('clients.current_page', 2)->assertJsonPath('clients.per_page', 20)->assertJsonPath('clients.total', 21);

        $officeEngineer = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $officeEngineer->id, 'engineering_office_id' => EngineeringOffice::factory()->create()->id, 'full_name' => 'Office engineer', 'status' => 'active']);
        $unresolved = User::factory()->create(['role' => UserRole::Engineer]);
        foreach ([$officeEngineer, $unresolved, User::factory()->create(['role' => UserRole::Client]), User::factory()->create(['role' => UserRole::Office]), User::factory()->create(['role' => UserRole::Admin])] as $actor) {
            $this->actingAs($actor)->getJson('/api/engineer/independent/clients')->assertForbidden();
        }
        $this->app['auth']->guard()->logout();
        $this->getJson('/api/engineer/independent/clients')->assertUnauthorized();
    }
}
