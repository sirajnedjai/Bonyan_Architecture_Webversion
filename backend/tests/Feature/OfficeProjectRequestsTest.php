<?php

namespace Tests\Feature;

use App\Enums\ContractStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Contract;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeProjectRequestsTest extends TestCase
{
    use RefreshDatabase;

    private function quotation(ProjectRequest $request, EngineeringOffice $office, QuotationStatus $status = QuotationStatus::Submitted, array $attributes = []): Quotation
    {
        return Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => EngineeringOffice::class,
            'proposer_id' => $office->id,
            'status' => $status,
            'amount' => '125000.00',
            'timeline_days' => 45,
            'valid_until' => now()->addDays(10),
            'submitted_at' => $status === QuotationStatus::Submitted ? now()->subDay() : null,
            ...$attributes,
        ]);
    }

    private function award(ProjectRequest $request, Client $client, Quotation $quotation): Project
    {
        $project = Project::factory()->create([
            'project_request_id' => $request->id,
            'client_id' => $client->id,
            'category_id' => $request->category_id,
            'status' => ProjectStatus::Pending,
        ]);
        Contract::factory()->create([
            'project_id' => $project->id,
            'quotation_id' => $quotation->id,
            'status' => ContractStatus::Pending,
            'total_amount' => $quotation->amount,
        ]);

        return $project;
    }

    public function test_request_list_applies_marketplace_visibility_and_safe_current_office_resource(): void
    {
        $office = EngineeringOffice::factory()->create();
        $client = Client::factory()->create();
        $open = ProjectRequest::factory()->create(['client_id' => $client->id, 'title' => 'Open hospital design']);
        $winningRequest = ProjectRequest::factory()->create(['client_id' => $client->id, 'title' => 'Awarded to this office']);
        $winningProposal = $this->quotation($winningRequest, $office, QuotationStatus::Accepted);
        $winningProject = $this->award($winningRequest, $client, $winningProposal);
        $hiddenRequest = ProjectRequest::factory()->create(['client_id' => $client->id, 'title' => 'Awarded elsewhere']);
        $otherOffice = EngineeringOffice::factory()->create();
        $otherProposal = $this->quotation($hiddenRequest, $otherOffice, QuotationStatus::Accepted);
        $this->award($hiddenRequest, $client, $otherProposal);

        $response = $this->actingAs($office->user)->getJson('/api/office/requests?search=Awarded');
        $response->assertOk()
            ->assertJsonPath('requests.data.0.id', $winningRequest->id)
            ->assertJsonPath('requests.data.0.request_state', 'awarded')
            ->assertJsonPath('requests.data.0.outcome', 'won')
            ->assertJsonPath('requests.data.0.project.id', $winningProject->id)
            ->assertJsonPath('requests.data.0.your_proposal.amount', '125000.00')
            ->assertJsonPath('requests.total', 1)
            ->assertJsonMissingPath('requests.data.0.client.email')
            ->assertJsonMissingPath('requests.data.0.client.phone');

        $this->actingAs($office->user)->getJson('/api/office/requests?search=Open%20hospital')
            ->assertOk()->assertJsonPath('requests.data.0.id', $open->id);
        $this->actingAs($office->user)->getJson('/api/office/requests?request_state=available')
            ->assertOk()->assertJsonFragment(['id' => $open->id, 'request_state' => 'available']);
        $this->actingAs($office->user)->getJson('/api/office/requests?proposal_state=accepted')
            ->assertOk()->assertJsonPath('requests.total', 1)->assertJsonPath('requests.data.0.id', $winningRequest->id);
    }

    public function test_detail_keeps_losing_office_history_private_and_hides_unrelated_awarded_request(): void
    {
        $winner = EngineeringOffice::factory()->create();
        $loser = EngineeringOffice::factory()->create();
        $outsider = EngineeringOffice::factory()->create();
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $winnerProposal = $this->quotation($request, $winner, QuotationStatus::Accepted);
        $loserProposal = $this->quotation($request, $loser, QuotationStatus::Rejected);
        $project = $this->award($request, $client, $winnerProposal);

        $this->actingAs($winner->user)->getJson("/api/office/requests/{$request->id}")
            ->assertOk()->assertJsonPath('request.outcome', 'won')->assertJsonPath('request.project.id', $project->id);
        $this->actingAs($loser->user)->getJson("/api/office/requests/{$request->id}")
            ->assertOk()->assertJsonPath('request.outcome', 'lost')
            ->assertJsonPath('request.your_proposal.id', $loserProposal->id)
            ->assertJsonPath('request.project', null)
            ->assertJsonPath('request.contract', null);
        $this->actingAs($outsider->user)->getJson("/api/office/requests/{$request->id}")->assertNotFound();
    }

    public function test_proposal_lifecycle_blocks_awarded_and_immutable_proposals_without_demoting_submissions(): void
    {
        $office = EngineeringOffice::factory()->create();
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $submitted = $this->quotation($request, $office);
        $payload = ['amount' => '140000.00', 'timeline_days' => 60, 'summary' => 'Updated proposal', 'submit' => false];

        $this->actingAs($office->user)->putJson("/api/office/requests/{$request->id}/proposal", $payload)
            ->assertOk()->assertJsonPath('proposal.status', 'submitted');
        $this->assertDatabaseHas('quotations', ['id' => $submitted->id, 'status' => QuotationStatus::Submitted->value]);

        $acceptedRequest = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $accepted = $this->quotation($acceptedRequest, $office, QuotationStatus::Accepted);
        $this->award($acceptedRequest, $client, $accepted);
        $this->actingAs($office->user)->putJson("/api/office/requests/{$acceptedRequest->id}/proposal", $payload)->assertConflict();

        $expiredRequest = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $this->quotation($expiredRequest, $office, QuotationStatus::Submitted, ['valid_until' => now()->subDay()]);
        $this->actingAs($office->user)->putJson("/api/office/requests/{$expiredRequest->id}/proposal", $payload)->assertUnprocessable();
    }

    public function test_acceptance_locks_award_boundary_rejects_expired_and_creates_one_contract_with_quotation_value(): void
    {
        $client = Client::factory()->create();
        $office = EngineeringOffice::factory()->create();
        $otherOffice = EngineeringOffice::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $selected = $this->quotation($request, $office, QuotationStatus::Submitted, ['amount' => '200000.00']);
        $competing = $this->quotation($request, $otherOffice, QuotationStatus::Submitted);

        $this->actingAs($client->user)->postJson("/api/client/proposals/{$selected->id}/accept")
            ->assertCreated()->assertJsonPath('contract.total_amount', '200000.00');
        $this->assertDatabaseHas('quotations', ['id' => $selected->id, 'status' => QuotationStatus::Accepted->value]);
        $this->assertDatabaseHas('quotations', ['id' => $competing->id, 'status' => QuotationStatus::Rejected->value]);
        $this->assertDatabaseCount('projects', 1);
        $this->assertDatabaseCount('contracts', 1);
        $this->actingAs($client->user)->postJson("/api/client/proposals/{$competing->id}/accept")->assertConflict();

        $expiredRequest = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $expired = $this->quotation($expiredRequest, $office, QuotationStatus::Submitted, ['valid_until' => now()->subDay()]);
        $this->actingAs($client->user)->postJson("/api/client/proposals/{$expired->id}/accept")->assertUnprocessable();
    }

    public function test_office_proposal_requires_current_office_engineers_and_office_endpoints_remain_role_protected(): void
    {
        $office = EngineeringOffice::factory()->create();
        $request = ProjectRequest::factory()->create();
        $otherOffice = EngineeringOffice::factory()->create();
        $otherEngineerUser = User::factory()->create(['role' => UserRole::Engineer]);
        $otherEngineer = Engineer::create(['user_id' => $otherEngineerUser->id, 'engineering_office_id' => $otherOffice->id, 'full_name' => $otherEngineerUser->name, 'status' => 'active']);

        $this->actingAs($office->user)->putJson("/api/office/requests/{$request->id}/proposal", [
            'amount' => '100.00', 'timeline_days' => 1, 'engineer_ids' => [$otherEngineer->id],
        ])->assertUnprocessable();
        $this->actingAs($request->client->user)->getJson("/api/office/requests/{$request->id}")->assertForbidden();
        $this->actingAs($otherEngineerUser)->getJson("/api/office/requests/{$request->id}")->assertForbidden();
    }

    public function test_proposal_editor_returns_canonical_office_engineer_options(): void
    {
        $office = EngineeringOffice::factory()->create();
        $engineerUser = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = Engineer::create(['user_id' => $engineerUser->id, 'engineering_office_id' => $office->id, 'full_name' => 'Office Engineer', 'status' => 'active', 'is_available' => true]);
        $request = ProjectRequest::factory()->create();

        $this->actingAs($office->user)->getJson("/api/office/requests/{$request->id}/proposal")
            ->assertOk()
            ->assertJsonPath('engineers.0.engineer_id', $engineer->id)
            ->assertJsonPath('engineers.0.name', 'Office Engineer')
            ->assertJsonMissingPath('engineers.0.id')
            ->assertJsonMissingPath('engineers.0.full_name');
    }

    public function test_database_prevents_duplicate_provider_quotations_for_one_request(): void
    {
        $office = EngineeringOffice::factory()->create();
        $request = ProjectRequest::factory()->create();
        $this->quotation($request, $office, QuotationStatus::Draft);

        $this->expectException(QueryException::class);
        $this->quotation($request, $office, QuotationStatus::Submitted);
    }
}
