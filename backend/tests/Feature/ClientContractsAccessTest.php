<?php

namespace Tests\Feature;

use App\Enums\ContractStatus;
use App\Models\Client;
use App\Models\Contract;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientContractsAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_client_only_receives_and_opens_its_own_contracts(): void
    {
        $client = Client::factory()->create();
        $otherClient = Client::factory()->create();
        $ownRequest = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $ownProject = Project::factory()->create(['client_id' => $client->id, 'project_request_id' => $ownRequest->id]);
        $own = Contract::factory()->create(['project_id' => $ownProject->id, 'quotation_id' => Quotation::factory()->create(['project_request_id' => $ownRequest->id])->id, 'status' => ContractStatus::Pending, 'signed_at' => null]);
        $otherRequest = ProjectRequest::factory()->create(['client_id' => $otherClient->id]);
        $otherProject = Project::factory()->create(['client_id' => $otherClient->id, 'project_request_id' => $otherRequest->id]);
        $other = Contract::factory()->create(['project_id' => $otherProject->id, 'quotation_id' => Quotation::factory()->create(['project_request_id' => $otherRequest->id])->id]);

        $this->actingAs($client->user)
            ->getJson('/api/client/contracts')
            ->assertOk()
            ->assertJsonPath('contracts.data.0.id', $own->id)
            ->assertJsonPath('contracts.data.0.requires_client_action', true)
            ->assertJsonMissing(['id' => $other->id]);

        $this->actingAs($client->user)->getJson("/api/client/contracts/{$own->id}")->assertOk()->assertJsonPath('contract.id', $own->id);
        $this->actingAs($client->user)->getJson("/api/client/contracts/{$other->id}")->assertNotFound();
    }
}
