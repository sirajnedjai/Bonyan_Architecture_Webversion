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
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeFinancialTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0: EngineeringOffice, 1: Contract, 2: Client} */
    private function officeContract(string $amount = '1000.00', ContractStatus $contractStatus = ContractStatus::Active, ProjectStatus $projectStatus = ProjectStatus::Active): array
    {
        $office = EngineeringOffice::factory()->create();
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $quotation = Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => EngineeringOffice::class,
            'proposer_id' => $office->id,
            'status' => QuotationStatus::Accepted,
            'amount' => $amount,
        ]);
        $project = Project::factory()->create([
            'project_request_id' => $request->id,
            'client_id' => $client->id,
            'status' => $projectStatus,
        ]);
        $contract = Contract::factory()->create([
            'project_id' => $project->id,
            'quotation_id' => $quotation->id,
            'status' => $contractStatus,
            'total_amount' => $amount,
        ]);

        return [$office, $contract, $client];
    }

    public function test_office_financial_summary_is_contract_scoped_and_uses_only_paid_payments(): void
    {
        [$office, $activeContract, $client] = $this->officeContract('1000.00');
        $cancelledRequest = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $cancelledQuotation = Quotation::factory()->create([
            'project_request_id' => $cancelledRequest->id,
            'proposer_type' => EngineeringOffice::class,
            'proposer_id' => $office->id,
            'status' => QuotationStatus::Accepted,
            'amount' => '400.00',
        ]);
        $cancelledProject = Project::factory()->create(['project_request_id' => $cancelledRequest->id, 'client_id' => $client->id, 'status' => ProjectStatus::Cancelled]);
        $cancelledContract = Contract::factory()->create(['project_id' => $cancelledProject->id, 'quotation_id' => $cancelledQuotation->id, 'status' => ContractStatus::Cancelled, 'total_amount' => '400.00']);
        [$otherOffice, $otherContract] = $this->officeContract('9000.00');

        Payment::query()->create(['contract_id' => $activeContract->id, 'reference' => 'PAY-OWN-PAID', 'amount' => '250.00', 'status' => PaymentStatus::Paid]);
        Payment::query()->create(['contract_id' => $activeContract->id, 'reference' => 'PAY-OWN-PENDING', 'amount' => '100.00', 'status' => PaymentStatus::Pending]);
        Payment::query()->create(['contract_id' => $activeContract->id, 'reference' => 'PAY-OWN-FAILED', 'amount' => '100.00', 'status' => PaymentStatus::Failed]);
        Payment::query()->create(['contract_id' => $cancelledContract->id, 'reference' => 'PAY-CANCELLED', 'amount' => '100.00', 'status' => PaymentStatus::Paid]);
        Payment::query()->create(['contract_id' => $otherContract->id, 'reference' => 'PAY-OTHER', 'amount' => '9000.00', 'status' => PaymentStatus::Paid]);
        Invoice::query()->create(['contract_id' => $activeContract->id, 'number' => 'INV-NOT-REVENUE', 'subtotal' => '9999.00', 'total' => '9999.00']);

        $response = $this->actingAs($office->user)->getJson('/api/office/financial')
            ->assertOk()
            ->assertJsonPath('summary.contracted_value', '1400.00')
            ->assertJsonPath('summary.recorded_payments', '350.00')
            ->assertJsonPath('summary.outstanding_amount', '750.00')
            ->assertJsonPath('summary.accepted_quotations', 2)
            ->assertJsonPath('contracts.data.0.client.id', $client->id)
            ->assertJsonMissingPath('invoices');

        $this->assertNotContains($otherContract->id, array_column($response->json('contracts.data'), 'contract_id'));
        $this->assertSame($otherOffice->id, $otherOffice->fresh()->id);
    }

    public function test_office_admin_can_record_partial_and_final_manual_payments_without_an_invoice(): void
    {
        [$office, $contract] = $this->officeContract('1000.00');

        $first = $this->actingAs($office->user)->postJson("/api/office/contracts/{$contract->id}/payments", [
            'amount' => '250.25',
            'paid_at' => now()->subDay()->toIso8601String(),
            'payment_method' => 'bank_transfer',
            'notes' => 'Transfer received outside BONYAN.',
            'invoice_id' => 999,
            'status' => 'pending',
        ])->assertCreated()
            ->assertJsonPath('payment.status', 'paid')
            ->assertJsonPath('payment.payment_method', 'bank_transfer')
            ->assertJsonPath('contract.recorded_payments', '250.25')
            ->assertJsonPath('contract.outstanding_amount', '749.75');

        $reference = $first->json('payment.reference');
        $this->assertMatchesRegularExpression('/^BON-PAY-[0-9A-Z]+$/', $reference);
        $this->assertDatabaseHas('payments', [
            'contract_id' => $contract->id,
            'reference' => $reference,
            'amount' => '250.25',
            'status' => PaymentStatus::Paid->value,
            'payment_method' => 'bank_transfer',
            'notes' => 'Transfer received outside BONYAN.',
            'invoice_id' => null,
        ]);

        $second = $this->actingAs($office->user)->postJson("/api/office/contracts/{$contract->id}/payments", [
            'amount' => '749.75',
            'paid_at' => now()->toIso8601String(),
            'payment_method' => 'cash',
        ])->assertCreated()
            ->assertJsonPath('contract.outstanding_amount', '0.00');
        $this->assertNotSame($reference, $second->json('payment.reference'));
    }

    public function test_overpayment_is_rejected_without_creating_a_payment(): void
    {
        [$office, $contract] = $this->officeContract('100.00');
        Payment::query()->create(['contract_id' => $contract->id, 'reference' => 'PAY-EXISTING', 'amount' => '40.00', 'status' => PaymentStatus::Paid]);

        $this->actingAs($office->user)->postJson("/api/office/contracts/{$contract->id}/payments", [
            'amount' => '60.01',
            'paid_at' => now()->toIso8601String(),
            'payment_method' => 'cash',
        ])->assertConflict()
            ->assertJsonPath('remaining_amount', '60.00');

        $this->assertDatabaseCount('payments', 1);
    }

    public function test_payment_validation_history_and_office_scoping_are_enforced(): void
    {
        [$office, $contract] = $this->officeContract('200.00');
        [$otherOffice, $otherContract] = $this->officeContract('300.00');
        Payment::query()->create([
            'contract_id' => $contract->id,
            'reference' => 'PAY-HISTORY',
            'amount' => '50.00',
            'status' => PaymentStatus::Paid,
            'payment_method' => 'cheque',
            'notes' => 'Cheque cleared.',
            'paid_at' => now()->subDays(2),
        ]);

        $this->actingAs($office->user)->postJson("/api/office/contracts/{$contract->id}/payments", [
            'amount' => '0', 'paid_at' => now()->toIso8601String(), 'payment_method' => 'wire', 'notes' => str_repeat('x', 2001),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['amount', 'payment_method', 'notes']);
        $this->actingAs($office->user)->getJson("/api/office/contracts/{$contract->id}/payments")
            ->assertOk()
            ->assertJsonPath('contract.outstanding_amount', '150.00')
            ->assertJsonPath('payments.data.0.reference', 'PAY-HISTORY')
            ->assertJsonPath('payments.data.0.payment_method', 'cheque')
            ->assertJsonPath('payments.data.0.notes', 'Cheque cleared.');

        $this->actingAs($office->user)->getJson("/api/office/contracts/{$otherContract->id}/payments")->assertNotFound();
        $this->actingAs($office->user)->postJson("/api/office/contracts/{$otherContract->id}/payments", [
            'amount' => '1.00', 'paid_at' => now()->toIso8601String(), 'payment_method' => 'other',
        ])->assertNotFound();

        $client = User::factory()->create(['role' => UserRole::Client]);
        $engineer = User::factory()->create(['role' => UserRole::Engineer]);
        $this->actingAs($client)->postJson("/api/office/contracts/{$contract->id}/payments", [])->assertForbidden();
        $this->actingAs($engineer)->postJson("/api/office/contracts/{$contract->id}/payments", [])->assertForbidden();
        $this->postJson("/api/office/contracts/{$contract->id}/payments", [])->assertForbidden();
        $this->assertSame($otherOffice->id, $otherOffice->fresh()->id);
    }

    public function test_completed_history_remains_visible_and_cancelled_contracts_cannot_receive_new_payments(): void
    {
        [$office, $contract] = $this->officeContract('500.00', ContractStatus::Completed, ProjectStatus::Completed);
        Payment::query()->create(['contract_id' => $contract->id, 'reference' => 'PAY-COMPLETED', 'amount' => '500.00', 'status' => PaymentStatus::Paid]);
        $contract->project->update(['status' => ProjectStatus::Cancelled]);
        $contract->update(['status' => ContractStatus::Cancelled]);

        $this->actingAs($office->user)->getJson("/api/office/contracts/{$contract->id}/payments")
            ->assertOk()
            ->assertJsonPath('contract.outstanding_amount', '0.00')
            ->assertJsonPath('payments.data.0.reference', 'PAY-COMPLETED');
        $this->actingAs($office->user)->postJson("/api/office/contracts/{$contract->id}/payments", [
            'amount' => '1.00', 'paid_at' => now()->toIso8601String(), 'payment_method' => 'other',
        ])->assertUnprocessable();
        $this->assertDatabaseHas('payments', ['reference' => 'PAY-COMPLETED']);
    }
}
