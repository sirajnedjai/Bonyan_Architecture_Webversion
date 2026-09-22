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
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeAnalyticsTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0: EngineeringOffice, 1: Project, 2: Contract, 3: Quotation} */
    private function officeProject(EngineeringOffice $office, Client $client, ProjectStatus $status, string $amount = '1000.00'): array
    {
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
            'status' => $status,
        ]);
        $contract = Contract::factory()->create([
            'project_id' => $project->id,
            'quotation_id' => $quotation->id,
            'status' => $status === ProjectStatus::Cancelled ? ContractStatus::Cancelled : ContractStatus::Active,
            'total_amount' => $amount,
        ]);

        return [$office, $project, $contract, $quotation];
    }

    private function engineer(EngineeringOffice $office, bool $available = true): Engineer
    {
        $user = User::factory()->create(['role' => UserRole::Engineer]);

        return Engineer::query()->create([
            'user_id' => $user->id,
            'engineering_office_id' => $office->id,
            'full_name' => $user->name,
            'is_available' => $available,
            'status' => 'active',
        ]);
    }

    public function test_analytics_returns_scoped_project_business_team_and_financial_aggregates(): void
    {
        $office = EngineeringOffice::factory()->create();
        $client = Client::factory()->create();
        [, $activeProject, $activeContract] = $this->officeProject($office, $client, ProjectStatus::Active, '1000.00');
        $this->officeProject($office, $client, ProjectStatus::Completed, '500.00');
        $this->officeProject($office, Client::factory()->create(), ProjectStatus::Cancelled, '400.00');
        $otherOffice = EngineeringOffice::factory()->create();
        [, $otherProject, $otherContract] = $this->officeProject($otherOffice, Client::factory()->create(), ProjectStatus::Active, '9000.00');
        $available = $this->engineer($office, true);
        $unavailable = $this->engineer($office, false);
        $otherEngineer = $this->engineer($otherOffice, true);
        $independentUser = User::factory()->create(['role' => UserRole::Engineer]);
        $independent = Engineer::query()->create(['user_id' => $independentUser->id, 'full_name' => $independentUser->name, 'is_available' => true]);
        $activeProject->engineers()->attach($available->id);
        $activeProject->engineers()->attach($unavailable->id);
        $otherProject->engineers()->attach($otherEngineer->id);
        $otherProject->engineers()->attach($independent->id);
        Payment::query()->create(['contract_id' => $activeContract->id, 'reference' => 'ANALYTICS-PAID', 'amount' => '250.00', 'status' => PaymentStatus::Paid, 'paid_at' => now()]);
        Payment::query()->create(['contract_id' => $activeContract->id, 'reference' => 'ANALYTICS-PENDING', 'amount' => '100.00', 'status' => PaymentStatus::Pending, 'paid_at' => now()]);
        Payment::query()->create(['contract_id' => $otherContract->id, 'reference' => 'ANALYTICS-OTHER', 'amount' => '9000.00', 'status' => PaymentStatus::Paid, 'paid_at' => now()]);

        Quotation::factory()->create(['proposer_type' => EngineeringOffice::class, 'proposer_id' => $office->id, 'status' => QuotationStatus::Submitted]);
        Quotation::factory()->create(['proposer_type' => EngineeringOffice::class, 'proposer_id' => $office->id, 'status' => QuotationStatus::Rejected]);
        Quotation::factory()->create(['proposer_type' => EngineeringOffice::class, 'proposer_id' => $office->id, 'status' => QuotationStatus::Expired]);

        $response = $this->actingAs($office->user)->getJson('/api/office/analytics')
            ->assertOk()
            ->assertJsonPath('overview.total_projects', 3)
            ->assertJsonPath('overview.active_projects', 1)
            ->assertJsonPath('overview.completed_projects', 1)
            ->assertJsonPath('overview.completion_rate', 33.33)
            ->assertJsonPath('business.submitted_quotations', 1)
            ->assertJsonPath('business.accepted_quotations', 3)
            ->assertJsonPath('business.quotation_acceptance_rate', 75)
            ->assertJsonPath('business.unique_clients', 2)
            ->assertJsonPath('team.total_engineers', 2)
            ->assertJsonPath('team.available_engineers', 1)
            ->assertJsonPath('team.engineers_with_active_assignments', 2)
            ->assertJsonPath('team.active_assignments', 2)
            ->assertJsonPath('financial.contracted_value', '1900.00')
            ->assertJsonPath('financial.recorded_payments', '250.00')
            ->assertJsonPath('financial.outstanding_amount', '1250.00')
            ->assertJsonPath('charts.project_status.0.status', 'draft')
            ->assertJsonPath('charts.project_status.0.count', 0);

        $workload = $response->json('charts.engineer_workload');
        $this->assertContains($available->id, array_column($workload, 'engineer_id'));
        $this->assertNotContains($otherEngineer->id, array_column($workload, 'engineer_id'));
    }

    public function test_analytics_handles_zero_denominators_and_returns_all_statuses_without_invalid_project_columns(): void
    {
        $office = EngineeringOffice::factory()->create();

        $this->actingAs($office->user)->getJson('/api/office/analytics')
            ->assertOk()
            ->assertJsonPath('overview.total_projects', 0)
            ->assertJsonPath('overview.completion_rate', 0)
            ->assertJsonPath('business.quotation_acceptance_rate', 0)
            ->assertJsonCount(6, 'charts.project_status')
            ->assertJsonPath('charts.project_status.5.status', 'cancelled')
            ->assertJsonPath('charts.project_status.5.count', 0);
    }

    public function test_monthly_recorded_payments_are_paid_at_scoped_and_include_zero_months(): void
    {
        Carbon::setTestNow('2026-09-15 12:00:00');
        $office = EngineeringOffice::factory()->create();
        [, , $contract] = $this->officeProject($office, Client::factory()->create(), ProjectStatus::Active);
        $other = EngineeringOffice::factory()->create();
        [, , $otherContract] = $this->officeProject($other, Client::factory()->create(), ProjectStatus::Active);
        Payment::query()->create(['contract_id' => $contract->id, 'reference' => 'MAY-PAID', 'amount' => '100.00', 'status' => PaymentStatus::Paid, 'paid_at' => '2026-05-02 10:00:00']);
        Payment::query()->create(['contract_id' => $contract->id, 'reference' => 'SEP-PAID', 'amount' => '55.00', 'status' => PaymentStatus::Paid, 'paid_at' => '2026-09-02 10:00:00']);
        Payment::query()->create(['contract_id' => $contract->id, 'reference' => 'NULL-PAID', 'amount' => '99.00', 'status' => PaymentStatus::Paid]);
        Payment::query()->create(['contract_id' => $contract->id, 'reference' => 'SEP-PENDING', 'amount' => '44.00', 'status' => PaymentStatus::Pending, 'paid_at' => '2026-09-02 10:00:00']);
        Payment::query()->create(['contract_id' => $otherContract->id, 'reference' => 'SEP-OTHER', 'amount' => '999.00', 'status' => PaymentStatus::Paid, 'paid_at' => '2026-09-02 10:00:00']);

        $months = $this->actingAs($office->user)->getJson('/api/office/analytics')->assertOk()->json('charts.monthly_recorded_payments');
        $this->assertCount(6, $months);
        $this->assertSame('2026-04', $months[0]['month']);
        $this->assertSame('0.00', $months[0]['amount']);
        $this->assertSame('100.00', $months[1]['amount']);
        $this->assertSame('55.00', $months[5]['amount']);

        Carbon::setTestNow();
    }

    public function test_analytics_is_restricted_to_office_admins(): void
    {
        $office = EngineeringOffice::factory()->create();
        $officeEngineer = $this->engineer($office);
        $client = User::factory()->create(['role' => UserRole::Client]);
        $independent = User::factory()->create(['role' => UserRole::Engineer]);

        $this->actingAs($client)->getJson('/api/office/analytics')->assertForbidden();
        $this->actingAs($officeEngineer->user)->getJson('/api/office/analytics')->assertForbidden();
        $this->actingAs($independent)->getJson('/api/office/analytics')->assertForbidden();
        // Existing RequireRole middleware returns 403 for guests across Office routes.
        $this->getJson('/api/office/analytics')->assertForbidden();
    }
}
