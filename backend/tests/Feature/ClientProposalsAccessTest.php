<?php

namespace Tests\Feature;

use App\Enums\QuotationStatus;
use App\Models\Client;
use App\Models\EngineeringOffice;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientProposalsAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_proposal_endpoints_reject_unauthenticated_users(): void
    {
        $proposal = Quotation::factory()->create();

        $this->getJson('/api/client/proposals')->assertUnauthorized();
        $this->getJson("/api/client/proposals/{$proposal->id}")->assertUnauthorized();
        $this->postJson("/api/client/proposals/{$proposal->id}/accept")->assertUnauthorized();
    }

    public function test_client_only_receives_safe_proposals_for_its_own_requests_and_can_open_its_own_detail(): void
    {
        $client = Client::factory()->create();
        $otherClient = Client::factory()->create();
        $office = EngineeringOffice::factory()->create(['name' => 'Atlas Engineering']);
        $ownRequest = ProjectRequest::factory()->create(['client_id' => $client->id, 'title' => 'Client villa']);
        $ownProposal = Quotation::factory()->create([
            'project_request_id' => $ownRequest->id,
            'proposer_type' => $office::class,
            'proposer_id' => $office->id,
            'status' => QuotationStatus::Submitted,
            'amount' => '250000.00',
            'valid_until' => today()->addWeek(),
        ]);
        $otherProposal = Quotation::factory()->create([
            'project_request_id' => ProjectRequest::factory()->create(['client_id' => $otherClient->id])->id,
            'proposer_type' => $office::class,
            'proposer_id' => $office->id,
            'status' => QuotationStatus::Submitted,
        ]);

        $this->actingAs($client->user)->getJson('/api/client/proposals')
            ->assertOk()
            ->assertJsonPath('proposals.data.0.id', $ownProposal->id)
            ->assertJsonPath('proposals.data.0.provider.name', 'Atlas Engineering')
            ->assertJsonPath('proposals.data.0.provider.type', 'office')
            ->assertJsonPath('proposals.data.0.request.title', 'Client villa')
            ->assertJsonPath('proposals.data.0.can_accept', true)
            ->assertJsonMissing(['id' => $otherProposal->id]);

        $this->actingAs($client->user)->getJson("/api/client/proposals/{$ownProposal->id}")
            ->assertOk()
            ->assertJsonPath('proposal.id', $ownProposal->id)
            ->assertJsonPath('proposal.can_accept', true);

        $this->actingAs($client->user)->getJson("/api/client/proposals/{$otherProposal->id}")->assertNotFound();
        $this->actingAs($client->user)->postJson("/api/client/proposals/{$otherProposal->id}/accept")->assertNotFound();
    }
}
