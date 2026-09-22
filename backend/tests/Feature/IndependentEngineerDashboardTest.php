<?php

namespace Tests\Feature;

use App\Enums\ContractStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Contract;
use App\Models\IndependentEngineer;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\Rating;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class IndependentEngineerDashboardTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0: User, 1: IndependentEngineer} */
    private function engineer(bool $verified = true): array
    {
        $user = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = IndependentEngineer::factory()->create([
            'user_id' => $user->id,
            'status' => 'active',
            'is_verified' => $verified,
            'verification_status' => $verified ? 'approved' : 'not_submitted',
        ]);

        return [$user, $engineer];
    }

    private function contractFor(IndependentEngineer $engineer, ContractStatus $status, int $amount, string $projectStatus = 'active', ?string $endsAt = null): Project
    {
        $request = ProjectRequest::factory()->create();
        $quotation = Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => IndependentEngineer::class,
            'proposer_id' => $engineer->id,
            'status' => QuotationStatus::Accepted,
            'amount' => $amount,
        ]);
        $project = Project::factory()->create([
            'project_request_id' => $request->id,
            'status' => $projectStatus,
            'ends_at' => $endsAt,
        ]);
        Contract::factory()->create([
            'project_id' => $project->id,
            'quotation_id' => $quotation->id,
            'status' => $status,
            'total_amount' => $amount,
        ]);

        return $project;
    }

    public function test_dashboard_returns_a_safe_authoritative_contract(): void
    {
        [$user, $engineer] = $this->engineer();
        $this->contractFor($engineer, ContractStatus::Active, 1500000);
        $request = ProjectRequest::factory()->create();
        $request->client->update(['phone' => '0550000000', 'address' => 'Private address']);

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/dashboard')
            ->assertOk()
            ->assertJsonPath('currency', 'DZD')
            ->assertJsonPath('metrics.contracted_value', '1500000.00')
            ->assertJsonPath('metrics.active_projects', 1)
            ->assertJsonPath('metrics.available_requests', 1)
            ->assertJsonPath('profile.can_submit_proposals', true)
            ->assertJsonMissingPath('metrics.total_earnings')
            ->assertJsonMissingPath('metrics.pending_requests')
            ->assertJsonMissingPath('metrics.reviews_count')
            ->assertJsonMissingPath('notifications')
            ->assertJsonMissingPath('unread_messages')
            ->assertJsonMissingPath('events')
            ->assertJsonMissingPath('profile_completion');

        $response->assertJsonMissing(['email' => $request->client->user->email, 'phone' => '0550000000', 'address' => 'Private address']);
        $this->assertArrayNotHasKey('user', $response->json('requests.0.client'));
    }

    public function test_contracted_value_is_a_decimal_string_for_only_non_cancelled_owned_contracts(): void
    {
        [$user, $engineer] = $this->engineer();
        [, $otherEngineer] = $this->engineer();
        $this->contractFor($engineer, ContractStatus::Pending, 1000);
        $this->contractFor($engineer, ContractStatus::Active, 2000);
        $this->contractFor($engineer, ContractStatus::Completed, 3000);
        $this->contractFor($engineer, ContractStatus::Cancelled, 4000);
        $this->contractFor($otherEngineer, ContractStatus::Active, 5000);

        $this->actingAs($user)->getJson('/api/engineer/independent/dashboard')
            ->assertOk()
            ->assertJsonPath('metrics.contracted_value', '6000.00');
    }

    public function test_active_project_preview_is_owned_bounded_and_operationally_ordered(): void
    {
        [$user, $engineer] = $this->engineer();
        $late = $this->contractFor($engineer, ContractStatus::Active, 100, ProjectStatus::Active->value, now()->addDays(10)->toDateTimeString());
        $soon = $this->contractFor($engineer, ContractStatus::Active, 100, ProjectStatus::Active->value, now()->addDay()->toDateTimeString());
        $this->contractFor($engineer, ContractStatus::Active, 100, ProjectStatus::OnHold->value);
        $this->contractFor($engineer, ContractStatus::Active, 100, ProjectStatus::Completed->value);
        foreach (range(1, 3) as $index) {
            $this->contractFor($engineer, ContractStatus::Active, 100, ProjectStatus::Active->value, now()->addDays(20 + $index)->toDateTimeString());
        }

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/dashboard')->assertOk();
        $response->assertJsonPath('metrics.active_projects', 5)
            ->assertJsonCount(4, 'projects')
            ->assertJsonPath('projects.0.id', $soon->id);
        $response->assertJsonMissingPath('projects.0.client.email')
            ->assertJsonMissingPath('projects.0.client.phone')
            ->assertJsonMissingPath('projects.0.milestones');
        $this->assertNotSame($late->id, $response->json('projects.0.id'));
    }

    public function test_available_request_metric_and_preview_mean_unawarded_requests_only(): void
    {
        [$user] = $this->engineer();
        $old = ProjectRequest::factory()->create(['created_at' => now()->subDay(), 'updated_at' => now()->subDay()]);
        $new = ProjectRequest::factory()->create(['created_at' => now()->addHour(), 'updated_at' => now()->addHour()]);
        $awarded = ProjectRequest::factory()->create();
        Project::factory()->create(['project_request_id' => $awarded->id]);
        foreach (range(1, 3) as $_) {
            ProjectRequest::factory()->create();
        }

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/dashboard')->assertOk();
        $response->assertJsonPath('metrics.available_requests', 5)
            ->assertJsonCount(4, 'requests')
            ->assertJsonPath('requests.0.id', $new->id);
        $this->assertNotContains($awarded->id, array_column($response->json('requests'), 'id'));
        $this->assertNotSame($old->id, $response->json('requests.0.id'));
        $response->assertJsonMissingPath('requests.0.client.email')
            ->assertJsonMissingPath('requests.0.client.phone')
            ->assertJsonMissingPath('requests.0.client.address');
    }

    public function test_proposals_and_ratings_are_scoped_and_safely_named(): void
    {
        [$user, $engineer] = $this->engineer();
        [, $otherEngineer] = $this->engineer();
        foreach ([QuotationStatus::Draft, QuotationStatus::Submitted, QuotationStatus::Accepted, QuotationStatus::Rejected, QuotationStatus::Expired] as $status) {
            Quotation::factory()->create(['proposer_type' => IndependentEngineer::class, 'proposer_id' => $engineer->id, 'status' => $status]);
        }
        Quotation::factory()->create(['proposer_type' => IndependentEngineer::class, 'proposer_id' => $otherEngineer->id]);
        Rating::factory()->create(['rateable_type' => $engineer->getMorphClass(), 'rateable_id' => $engineer->id, 'score' => 4]);
        Rating::factory()->create(['rateable_type' => $engineer->getMorphClass(), 'rateable_id' => $engineer->id, 'score' => 5]);
        Rating::factory()->create(['rateable_type' => $otherEngineer->getMorphClass(), 'rateable_id' => $otherEngineer->id, 'score' => 1]);

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/dashboard')->assertOk();
        $response->assertJsonPath('metrics.average_rating', 4.5)
            ->assertJsonPath('metrics.ratings_count', 2)
            ->assertJsonMissingPath('metrics.reviews_count')
            ->assertJsonCount(4, 'proposals')
            ->assertJsonMissingPath('proposals.0.proposer_id')
            ->assertJsonMissingPath('proposals.0.project_request_id');
    }

    public function test_zero_ratings_and_canonical_verification_capability_are_reported(): void
    {
        [$user] = $this->engineer(false);
        $this->actingAs($user)->getJson('/api/engineer/independent/dashboard')
            ->assertOk()
            ->assertJsonPath('metrics.average_rating', 0)
            ->assertJsonPath('metrics.ratings_count', 0)
            ->assertJsonPath('profile.can_submit_proposals', false)
            ->assertJsonPath('profile.verification_status', 'not_submitted');
    }
}
