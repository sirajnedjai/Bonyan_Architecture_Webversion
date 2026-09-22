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
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\Rating;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class IndependentEngineerAnalyticsTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0: User, 1: IndependentEngineer} */
    private function engineer(): array
    {
        $user = User::factory()->create(['role' => UserRole::Engineer]);

        return [$user, IndependentEngineer::factory()->create(['user_id' => $user->id, 'status' => 'active'])];
    }

    private function project(IndependentEngineer $engineer, Client $client, ProjectStatus $projectStatus, ContractStatus $contractStatus = ContractStatus::Active, string $amount = '100.00', string $title = 'Owned project'): Contract
    {
        $request = ProjectRequest::factory()->create(['client_id' => $client->id, 'title' => $title]);
        $quotation = Quotation::factory()->create(['project_request_id' => $request->id, 'proposer_type' => IndependentEngineer::class, 'proposer_id' => $engineer->id, 'status' => QuotationStatus::Accepted, 'amount' => $amount]);
        $project = Project::factory()->create(['project_request_id' => $request->id, 'client_id' => $client->id, 'title' => $title, 'status' => $projectStatus]);

        return Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $quotation->id, 'status' => $contractStatus, 'total_amount' => $amount]);
    }

    private function proposal(IndependentEngineer $engineer, Client $client, QuotationStatus $status, ?string $validUntil = null): Quotation
    {
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);

        return Quotation::factory()->create(['project_request_id' => $request->id, 'proposer_type' => IndependentEngineer::class, 'proposer_id' => $engineer->id, 'status' => $status, 'valid_until' => $validUntil]);
    }

    public function test_analytics_returns_a_safe_scoped_stable_aggregate_contract(): void
    {
        Carbon::setTestNow('2026-09-15 12:00:00');
        [$user, $engineer] = $this->engineer();
        $client = Client::factory()->create(['phone' => '0550000000', 'address' => 'Private address']);
        $active = $this->project($engineer, $client, ProjectStatus::Active, amount: '1000.00');
        $this->project($engineer, $client, ProjectStatus::Completed, amount: '500.00');
        $cancelled = $this->project($engineer, Client::factory()->create(), ProjectStatus::Cancelled, ContractStatus::Cancelled, '400.00');
        [$otherUser, $otherEngineer] = $this->engineer();
        $other = $this->project($otherEngineer, Client::factory()->create(), ProjectStatus::Active, amount: '9000.00');
        $proposalOnlyClient = Client::factory()->create();
        $this->proposal($engineer, $proposalOnlyClient, QuotationStatus::Draft);
        $this->proposal($engineer, $proposalOnlyClient, QuotationStatus::Submitted, now()->addDay()->toDateString());
        $this->proposal($engineer, $proposalOnlyClient, QuotationStatus::Accepted);
        $this->proposal($engineer, $proposalOnlyClient, QuotationStatus::Rejected);
        $this->proposal($engineer, $proposalOnlyClient, QuotationStatus::Submitted, now()->subDay()->toDateString());
        Payment::query()->create(['contract_id' => $active->id, 'reference' => 'OWN-PAID', 'amount' => '250.25', 'status' => PaymentStatus::Paid, 'paid_at' => now()]);
        Payment::query()->create(['contract_id' => $active->id, 'reference' => 'OWN-PENDING', 'amount' => '100.00', 'status' => PaymentStatus::Pending, 'paid_at' => now()]);
        Payment::query()->create(['contract_id' => $cancelled->id, 'reference' => 'CANCELLED-HISTORY', 'amount' => '50.00', 'status' => PaymentStatus::Paid, 'paid_at' => now()->subMonths(4), 'notes' => 'Private note']);
        Payment::query()->create(['contract_id' => $active->id, 'reference' => 'NULL-PAID', 'amount' => '50.00', 'status' => PaymentStatus::Paid]);
        Payment::query()->create(['contract_id' => $other->id, 'reference' => 'OTHER-PAID', 'amount' => '9000.00', 'status' => PaymentStatus::Paid, 'paid_at' => now()]);
        Rating::query()->create(['user_id' => $user->id, 'rateable_type' => 'independent_engineer', 'rateable_id' => $engineer->id, 'score' => 4]);
        Rating::query()->create(['user_id' => $user->id, 'rateable_type' => 'independent_engineer', 'rateable_id' => $engineer->id, 'score' => 5]);
        Rating::query()->create(['user_id' => $otherUser->id, 'rateable_type' => 'independent_engineer', 'rateable_id' => $otherEngineer->id, 'score' => 1]);

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/analytics')->assertOk()
            ->assertJsonPath('overview.total_projects', 3)->assertJsonPath('overview.active_projects', 1)
            ->assertJsonPath('overview.completed_projects', 1)->assertJsonPath('overview.completion_rate', 33.33)
            ->assertJsonPath('business.submitted_proposals', 1)->assertJsonPath('business.accepted_proposals', 4)
            ->assertJsonPath('business.proposal_success_rate', 80)->assertJsonPath('business.total_clients', 2)
            ->assertJsonPath('reputation.average_rating', 4.5)->assertJsonPath('reputation.ratings_count', 2)
            ->assertJsonPath('financial.contracted_value', '1900.00')->assertJsonPath('financial.recorded_payments', '350.25')
            ->assertJsonPath('financial.outstanding_amount', '1199.75')->assertJsonPath('currency', 'DZD')
            ->assertJsonCount(6, 'charts.project_status')->assertJsonCount(4, 'charts.proposal_outcomes')->assertJsonCount(6, 'charts.monthly_recorded_payments');
        $response->assertJsonMissing(['revenue' => 0, 'projects_active' => 1, 'proposals_submitted' => 1, 'email' => $client->user->email, 'phone' => '0550000000', 'address' => 'Private address', 'reference' => 'OWN-PAID', 'notes' => 'Private note', 'id' => $other->id]);
        $this->assertSame(['draft', 'pending', 'active', 'on_hold', 'completed', 'cancelled'], array_column($response->json('charts.project_status'), 'status'));
        $this->assertSame(['submitted', 'accepted', 'rejected', 'expired'], array_column($response->json('charts.proposal_outcomes'), 'status'));
        $months = $response->json('charts.monthly_recorded_payments');
        $this->assertSame('2026-04', $months[0]['month']);
        $this->assertSame('50.00', $months[1]['amount']);
        $this->assertSame('250.25', $months[5]['amount']);
        $this->assertSame('0.00', $months[0]['amount']);
        Carbon::setTestNow();
        $this->assertSame($otherUser->id, $otherUser->fresh()->id);
    }

    public function test_zero_data_and_workspace_authorization_are_safe(): void
    {
        $this->getJson('/api/engineer/independent/analytics')->assertUnauthorized();
        [$user] = $this->engineer();
        $this->actingAs($user)->getJson('/api/engineer/independent/analytics')->assertOk()
            ->assertJsonPath('overview.total_projects', 0)->assertJsonPath('overview.completion_rate', 0)
            ->assertJsonPath('business.proposal_success_rate', 0)->assertJsonPath('reputation.average_rating', 0)
            ->assertJsonPath('financial.contracted_value', '0.00')->assertJsonPath('charts.monthly_recorded_payments.0.amount', '0.00');
        $officeEngineer = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $officeEngineer->id, 'engineering_office_id' => EngineeringOffice::factory()->create()->id, 'full_name' => 'Office engineer', 'status' => 'active']);
        foreach ([$officeEngineer, User::factory()->create(['role' => UserRole::Engineer]), User::factory()->create(['role' => UserRole::Client]), User::factory()->create(['role' => UserRole::Office]), User::factory()->create(['role' => UserRole::Admin])] as $blocked) {
            $this->actingAs($blocked)->getJson('/api/engineer/independent/analytics')->assertForbidden();
        }
    }
}
