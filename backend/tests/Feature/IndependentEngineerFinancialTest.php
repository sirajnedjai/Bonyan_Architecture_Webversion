<?php

namespace Tests\Feature;

use App\Enums\ContractStatus;
use App\Enums\PaymentStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Contract;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class IndependentEngineerFinancialTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0: User, 1: IndependentEngineer, 2: Contract} */
    private function engineerContract(string $value = '1000.00', ContractStatus $contractStatus = ContractStatus::Active, ProjectStatus $projectStatus = ProjectStatus::Active, string $title = 'Villa design'): array
    {
        $user = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = IndependentEngineer::factory()->create(['user_id' => $user->id, 'status' => 'active']);
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id, 'title' => $title]);
        $quotation = Quotation::factory()->create(['project_request_id' => $request->id, 'proposer_type' => IndependentEngineer::class, 'proposer_id' => $engineer->id, 'status' => QuotationStatus::Accepted, 'amount' => $value]);
        $project = Project::factory()->create(['project_request_id' => $request->id, 'client_id' => $client->id, 'title' => $title, 'status' => $projectStatus]);
        $contract = Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $quotation->id, 'total_amount' => $value, 'status' => $contractStatus]);

        return [$user, $engineer, $contract];
    }

    public function test_financial_is_scoped_safe_and_counts_only_paid_payments(): void
    {
        [$user, $engineer, $contract] = $this->engineerContract('1000.00');
        [, , $cancelled] = $this->engineerContractFor($engineer, '400.00', ContractStatus::Cancelled, ProjectStatus::Cancelled, 'Cancelled archive');
        [$otherUser, , $other] = $this->engineerContract('9000.00', ContractStatus::Active, ProjectStatus::Active, 'Other project');
        Payment::query()->create(['contract_id' => $contract->id, 'reference' => 'PAID', 'amount' => '250.25', 'status' => PaymentStatus::Paid]);
        Payment::query()->create(['contract_id' => $contract->id, 'reference' => 'PENDING', 'amount' => '100.00', 'status' => PaymentStatus::Pending]);
        Payment::query()->create(['contract_id' => $cancelled->id, 'reference' => 'HISTORY', 'amount' => '50.00', 'status' => PaymentStatus::Paid, 'notes' => 'Historical receipt']);

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/financial?search=Villa&status=active')
            ->assertOk()->assertJsonPath('currency', 'DZD')->assertJsonPath('summary.contracted_value', '1400.00')
            ->assertJsonPath('summary.recorded_payments', '300.25')->assertJsonPath('summary.outstanding_amount', '749.75')
            ->assertJsonPath('summary.active_contracts_count', 1)->assertJsonPath('contracts.data.0.id', $contract->id)
            ->assertJsonPath('contracts.data.0.total_amount', '1000.00')->assertJsonPath('contracts.data.0.outstanding_amount', '749.75');
        $response->assertJsonMissing(['email' => $contract->project->client->user->email, 'id' => $other->id, 'reference' => 'PAID']);
        $this->actingAs($user)->getJson('/api/engineer/independent/financial?per_page=1')
            ->assertOk()->assertJsonPath('contracts.per_page', 1)->assertJsonPath('contracts.total', 2);
        $this->actingAs($user)->getJson('/api/engineer/independent/financial?status=nope')->assertUnprocessable();
        $this->actingAs($user)->getJson('/api/engineer/independent/financial/contracts/'.$other->id)->assertNotFound();
        $this->actingAs($otherUser)->getJson('/api/engineer/independent/financial/contracts/'.$contract->id)->assertNotFound();
    }

    public function test_cancelled_history_has_zero_outstanding_and_exposes_only_safe_paid_payment_dtos(): void
    {
        [$user, , $contract] = $this->engineerContract('500.00', ContractStatus::Cancelled, ProjectStatus::Cancelled);
        Payment::query()->create(['contract_id' => $contract->id, 'reference' => 'PAID-HISTORY', 'amount' => '500.00', 'status' => PaymentStatus::Paid, 'notes' => 'Paid in person', 'paid_at' => now()]);
        Payment::query()->create(['contract_id' => $contract->id, 'reference' => 'PENDING-HIDDEN', 'amount' => '20.00', 'status' => PaymentStatus::Pending]);

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/financial/contracts/'.$contract->id)
            ->assertOk()->assertJsonPath('contract.outstanding_amount', '0.00')->assertJsonPath('payments.data.0.amount', '500.00')
            ->assertJsonPath('payments.data.0.method', 'manual')->assertJsonPath('payments.data.0.note', 'Paid in person');
        $response->assertJsonMissing(['reference' => 'PAID-HISTORY', 'payment_method' => null, 'invoice_id' => null, 'reference' => 'PENDING-HIDDEN']);
        $client = User::factory()->create(['role' => UserRole::Client]);
        $this->actingAs($client)->getJson('/api/engineer/independent/financial')->assertForbidden();
    }

    public function test_verified_engineer_creates_one_safe_invoice_for_an_owned_contract(): void
    {
        [$user, $engineer, $contract] = $this->engineerContract();
        $engineer->update(['is_verified' => true, 'verification_status' => 'approved']);
        $payload = ['contract_id' => $contract->id, 'subtotal' => '500.00', 'tax' => '50.00', 'due_at' => now()->addWeek()->toDateString()];

        $response = $this->actingAs($user)->postJson('/api/engineer/independent/financial/invoices', $payload)
            ->assertCreated()->assertJsonPath('invoice.subtotal', '500.00')->assertJsonPath('invoice.total', '550.00');
        $response->assertJsonMissing(['contract_id' => $contract->id, 'user_id' => $user->id, 'created_at' => null, 'updated_at' => null]);
        $this->actingAs($user)->postJson('/api/engineer/independent/financial/invoices', $payload)
            ->assertConflict()->assertJsonPath('message', 'An invoice already exists for this contract.');
        $this->assertDatabaseCount('invoices', 1);
    }

    public function test_invoice_creation_rejects_invalid_and_other_engineer_contracts(): void
    {
        [$user, $engineer] = $this->engineerContract();
        $engineer->update(['is_verified' => true, 'verification_status' => 'approved']);
        [, , $otherContract] = $this->engineerContract();
        $payload = ['contract_id' => $otherContract->id, 'subtotal' => '100.00', 'due_at' => now()->addWeek()->toDateString()];
        $this->actingAs($user)->postJson('/api/engineer/independent/financial/invoices', $payload)->assertNotFound();
        $this->actingAs($user)->postJson('/api/engineer/independent/financial/invoices', ['contract_id' => $otherContract->id, 'subtotal' => '0', 'due_at' => now()->subDay()->toDateString()])
            ->assertUnprocessable()->assertJsonValidationErrors(['subtotal', 'due_at']);
        $this->assertDatabaseCount('invoices', 0);
    }

    public function test_invoice_detail_is_owned_and_returns_only_the_safe_engineer_dto(): void
    {
        [$user, , $contract] = $this->engineerContract('1000.00');
        $invoice = Invoice::factory()->create(['contract_id' => $contract->id, 'subtotal' => '500.00', 'tax' => '50.00', 'total' => '550.00']);
        Payment::query()->create(['contract_id' => $contract->id, 'invoice_id' => $invoice->id, 'reference' => 'PRIVATE-REFERENCE', 'amount' => '200.00', 'status' => PaymentStatus::Paid, 'notes' => 'Paid offline', 'paid_at' => now()]);
        Payment::query()->create(['contract_id' => $contract->id, 'invoice_id' => $invoice->id, 'reference' => 'PENDING-HIDDEN', 'amount' => '100.00', 'status' => PaymentStatus::Pending]);

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/financial/invoices/'.$invoice->id)
            ->assertOk()
            ->assertJsonPath('currency', 'DZD')
            ->assertJsonPath('invoice.id', $invoice->id)
            ->assertJsonPath('invoice.total', '550.00')
            ->assertJsonPath('invoice.paid_amount', '200.00')
            ->assertJsonPath('invoice.outstanding_amount', '350.00')
            ->assertJsonPath('invoice.contract.id', $contract->id)
            ->assertJsonPath('payments.data.0.method', 'manual')
            ->assertJsonPath('payments.data.0.note', 'Paid offline');
        $response->assertJsonMissing(['contract_id' => $contract->id, 'quotation_id' => $contract->quotation_id, 'user_id' => $user->id, 'email' => $contract->project->client->user->email, 'invoice_id' => $invoice->id, 'reference' => 'PRIVATE-REFERENCE'])
            ->assertJsonMissing(['reference' => 'PENDING-HIDDEN']);

        [$other] = $this->engineerContract();
        $this->actingAs($other)->getJson('/api/engineer/independent/financial/invoices/'.$invoice->id)->assertNotFound();
        $officeUser = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $officeUser->id, 'engineering_office_id' => EngineeringOffice::factory()->create()->id, 'full_name' => $officeUser->name, 'status' => 'active']);
        $this->actingAs($officeUser)->getJson('/api/engineer/independent/financial/invoices/'.$invoice->id)->assertForbidden();
    }

    /** @return array{0: User, 1: IndependentEngineer, 2: Contract} */
    private function engineerContractFor(IndependentEngineer $engineer, string $value, ContractStatus $contractStatus, ProjectStatus $projectStatus, string $title): array
    {
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id, 'title' => $title]);
        $quotation = Quotation::factory()->create(['project_request_id' => $request->id, 'proposer_type' => IndependentEngineer::class, 'proposer_id' => $engineer->id, 'status' => QuotationStatus::Accepted]);
        $project = Project::factory()->create(['project_request_id' => $request->id, 'client_id' => $client->id, 'title' => $title, 'status' => $projectStatus]);
        $contract = Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $quotation->id, 'total_amount' => $value, 'status' => $contractStatus]);

        return [$engineer->user, $engineer, $contract];
    }
}
