<?php

namespace Tests\Feature;

use App\Enums\ContractStatus;
use App\Enums\PaymentStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Contract;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeClientsTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{project: Project, contract: Contract} */
    private function projectFor(EngineeringOffice $office, Client $client, array $attributes = []): array
    {
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $project = Project::factory()->create([
            'project_request_id' => $request->id,
            'client_id' => $client->id,
            'category_id' => $request->category_id,
            'title' => $attributes['title'] ?? 'Contracted Office Project',
            'status' => $attributes['status'] ?? ProjectStatus::Active,
            'updated_at' => $attributes['updated_at'] ?? now(),
        ]);
        $quotation = Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => EngineeringOffice::class,
            'proposer_id' => $office->id,
            'status' => QuotationStatus::Accepted,
            'amount' => $attributes['amount'] ?? '1000.00',
        ]);
        $contract = Contract::factory()->create([
            'project_id' => $project->id,
            'quotation_id' => $quotation->id,
            'status' => $attributes['contract_status'] ?? ContractStatus::Active,
            'total_amount' => $attributes['amount'] ?? '1000.00',
        ]);

        return compact('project', 'contract');
    }

    public function test_list_is_contract_scoped_safe_and_uses_office_only_counts_and_financial_totals(): void
    {
        $officeA = EngineeringOffice::factory()->create();
        $officeB = EngineeringOffice::factory()->create();
        $shared = Client::factory()->create(['company_name' => 'Shared Design LLC']);
        $shared->user->update(['name' => 'Amina Shared', 'email' => 'amina@example.test', 'phone' => '0550000000', 'location' => 'Algiers']);
        $mine = $this->projectFor($officeA, $shared, ['amount' => '1500.00', 'status' => ProjectStatus::Active, 'updated_at' => now()->subDay()]);
        $other = $this->projectFor($officeB, $shared, ['amount' => '9000.00', 'status' => ProjectStatus::Completed]);
        Payment::create(['contract_id' => $mine['contract']->id, 'reference' => 'CLIENT-A-PAID', 'amount' => '500.00', 'status' => PaymentStatus::Paid, 'paid_at' => now()]);
        Payment::create(['contract_id' => $other['contract']->id, 'reference' => 'CLIENT-B-PAID', 'amount' => '9000.00', 'status' => PaymentStatus::Paid, 'paid_at' => now()]);
        $openOnly = Client::factory()->create();
        ProjectRequest::factory()->create(['client_id' => $openOnly->id]);
        $lostOnly = Client::factory()->create();
        $lostRequest = ProjectRequest::factory()->create(['client_id' => $lostOnly->id, 'title' => 'Lost Office Request']);
        Quotation::factory()->create(['project_request_id' => $lostRequest->id, 'proposer_type' => EngineeringOffice::class, 'proposer_id' => $officeA->id, 'status' => QuotationStatus::Rejected]);

        $response = $this->actingAs($officeA->user)->getJson('/api/office/clients?search=Shared');
        $response->assertOk()
            ->assertJsonPath('clients.data.0.id', $shared->id)
            ->assertJsonPath('clients.data.0.projects_count', 1)
            ->assertJsonPath('clients.data.0.active_projects_count', 1)
            ->assertJsonPath('clients.data.0.completed_projects_count', 0)
            ->assertJsonPath('clients.data.0.financial.contracted_value', '1500.00')
            ->assertJsonPath('clients.data.0.financial.recorded_payments', '500.00')
            ->assertJsonPath('clients.data.0.financial.outstanding_amount', '1000.00')
            ->assertJsonPath('clients.data.0.company_name', 'Shared Design LLC')
            ->assertJsonMissing(['id' => $openOnly->id])
            ->assertJsonMissingPath('clients.data.0.address')
            ->assertJsonMissingPath('clients.data.0.role')
            ->assertJsonMissingPath('clients.data.0.email_verified_at')
            ->assertJsonMissingPath('clients.data.0.avatar_path');

        $this->actingAs($officeA->user)->getJson('/api/office/clients?search=amina@example.test')->assertOk()->assertJsonPath('clients.total', 1);
        $this->actingAs($officeA->user)->getJson('/api/office/clients?search=Shared%20Design')->assertOk()->assertJsonPath('clients.total', 1);
        $this->actingAs($officeA->user)->getJson('/api/office/clients?search=Lost%20Office')->assertOk()->assertJsonPath('clients.total', 0);
    }

    public function test_historical_cancelled_client_and_global_metrics_follow_canonical_rules(): void
    {
        $office = EngineeringOffice::factory()->create();
        $historical = Client::factory()->create();
        $cancelled = $this->projectFor($office, $historical, ['amount' => '800.00', 'status' => ProjectStatus::Cancelled, 'contract_status' => ContractStatus::Cancelled]);
        Payment::create(['contract_id' => $cancelled['contract']->id, 'reference' => 'CANCELLED-PAID', 'amount' => '300.00', 'status' => PaymentStatus::Paid, 'paid_at' => now()]);
        $repeat = Client::factory()->create();
        $this->projectFor($office, $repeat, ['amount' => '100.00', 'status' => ProjectStatus::Active]);
        $this->projectFor($office, $repeat, ['amount' => '200.00', 'status' => ProjectStatus::Completed]);

        $response = $this->actingAs($office->user)->getJson('/api/office/clients');
        $response->assertOk()
            ->assertJsonPath('summary.total_clients', 2)
            ->assertJsonPath('summary.active_clients', 1)
            ->assertJsonPath('summary.repeat_clients', 1)
            ->assertJsonPath('summary.clients_with_outstanding', 1);
        $historicalItem = collect($response->json('clients.data'))->firstWhere('id', $historical->id);
        $this->assertSame('0.00', $historicalItem['financial']['outstanding_amount']);
        $this->assertSame('300.00', $historicalItem['financial']['recorded_payments']);
    }

    public function test_detail_is_scoped_to_the_current_office_and_preserves_only_its_project_history(): void
    {
        $officeA = EngineeringOffice::factory()->create();
        $officeB = EngineeringOffice::factory()->create();
        $shared = Client::factory()->create();
        $mine = $this->projectFor($officeA, $shared, ['title' => 'Office A Project', 'amount' => '400.00', 'status' => ProjectStatus::Completed]);
        $other = $this->projectFor($officeB, $shared, ['title' => 'Office B Project', 'amount' => '900.00']);
        $onlyOther = Client::factory()->create();
        $this->projectFor($officeB, $onlyOther);

        $this->actingAs($officeA->user)->getJson("/api/office/clients/{$shared->id}")
            ->assertOk()
            ->assertJsonPath('client.id', $shared->id)
            ->assertJsonPath('financial.contracted_value', '400.00')
            ->assertJsonPath('projects.data.0.id', $mine['project']->id)
            ->assertJsonMissing(['id' => $other['project']->id])
            ->assertJsonMissingPath('client.address');
        $this->actingAs($officeA->user)->getJson("/api/office/clients/{$onlyOther->id}")->assertNotFound();
    }

    public function test_client_endpoint_is_restricted_to_authenticated_office_admins_and_paginates(): void
    {
        $office = EngineeringOffice::factory()->create();
        foreach (range(1, 13) as $index) {
            $this->projectFor($office, Client::factory()->create(), ['title' => "Client project {$index}"]);
        }
        $this->actingAs($office->user)->getJson('/api/office/clients?page=2')->assertOk()->assertJsonPath('clients.current_page', 2)->assertJsonPath('clients.per_page', 12);
        $this->actingAs(User::factory()->create(['role' => UserRole::Client]))->getJson('/api/office/clients')->assertForbidden();
        $this->actingAs(User::factory()->create(['role' => UserRole::Engineer]))->getJson('/api/office/clients')->assertForbidden();
        $this->actingAs(IndependentEngineer::factory()->create()->user)->getJson('/api/office/clients')->assertForbidden();
        $this->getJson('/api/office/clients')->assertForbidden();
    }
}
