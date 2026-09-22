<?php

namespace Tests\Feature;

use App\Enums\PaymentStatus;
use App\Models\Client;
use App\Models\Contract;
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientFinancialAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_client_only_receives_financial_data_for_its_own_contracts(): void
    {
        $client = Client::factory()->create();
        $otherClient = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $project = Project::factory()->create(['client_id' => $client->id, 'project_request_id' => $request->id]);
        $contract = Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => Quotation::factory()->create(['project_request_id' => $request->id])->id, 'total_amount' => '1000.00']);
        Payment::query()->create(['contract_id' => $contract->id, 'reference' => 'PAY-OWN-001', 'amount' => '250.00', 'status' => PaymentStatus::Paid]);
        $otherRequest = ProjectRequest::factory()->create(['client_id' => $otherClient->id]);
        $otherProject = Project::factory()->create(['client_id' => $otherClient->id, 'project_request_id' => $otherRequest->id]);
        $other = Contract::factory()->create(['project_id' => $otherProject->id, 'quotation_id' => Quotation::factory()->create(['project_request_id' => $otherRequest->id])->id, 'total_amount' => '9000.00']);

        $this->actingAs($client->user)->getJson('/api/client/financial')
            ->assertOk()
            ->assertJsonPath('summary.total_contract_value', '1000')
            ->assertJsonPath('summary.recorded_payments', '250')
            ->assertJsonPath('projects.data.0.id', $contract->id)
            ->assertJsonPath('projects.data.0.remaining_amount', '750')
            ->assertJsonMissing(['id' => $other->id]);
    }
}
