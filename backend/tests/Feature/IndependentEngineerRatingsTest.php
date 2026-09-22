<?php

namespace Tests\Feature;

use App\Enums\ContractStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Contract;
use App\Models\IndependentEngineer;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\Rating;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class IndependentEngineerRatingsTest extends TestCase
{
    use RefreshDatabase;

    private function fixture(ProjectStatus $status = ProjectStatus::Completed): array
    {
        $user = User::factory()->create(['role' => UserRole::Client]);
        $client = Client::factory()->create(['user_id' => $user->id, 'phone' => '0550000000', 'address' => 'Private']);
        $engineerUser = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = IndependentEngineer::factory()->create(['user_id' => $engineerUser->id, 'status' => 'active']);
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $quote = Quotation::factory()->create(['project_request_id' => $request->id, 'proposer_type' => $engineer->getMorphClass(), 'proposer_id' => $engineer->id, 'status' => QuotationStatus::Accepted]);
        $project = Project::factory()->create(['project_request_id' => $request->id, 'client_id' => $client->id, 'status' => $status, 'title' => 'Villa']);
        Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $quote->id, 'status' => ContractStatus::Completed]);

        return [$user, $engineerUser, $engineer, $project];
    }

    public function test_completed_client_project_can_be_rated_once_with_server_derived_identity_and_safe_history(): void
    {
        [$clientUser,$engineerUser,$engineer,$project] = $this->fixture();
        $created = $this->actingAs($clientUser)->postJson("/api/client/projects/{$project->id}/rating", ['score' => 5, 'comment' => '  Professional and responsive.  ', 'user_id' => 999, 'rateable_type' => 'engineering_office', 'rateable_id' => 999])->assertCreated()->assertJsonPath('rating.score', 5)->assertJsonPath('rating.project.title', 'Villa')->assertJsonPath('rating.provider.type', 'independent_engineer');
        $created->assertJsonMissing(['user_id' => 999, 'rateable_type' => 'engineering_office', 'phone' => '0550000000']);
        $this->assertDatabaseHas('ratings', ['project_id' => $project->id, 'user_id' => $clientUser->id, 'rateable_type' => $engineer->getMorphClass(), 'rateable_id' => $engineer->id, 'comment' => 'Professional and responsive.']);
        $this->actingAs($clientUser)->postJson("/api/client/projects/{$project->id}/rating", ['score' => 5])->assertConflict();
        $this->actingAs($engineerUser)->getJson('/api/engineer/independent/ratings')->assertOk()->assertJsonPath('summary.average_rating', 5)->assertJsonPath('ratings.data.0.client.name', $clientUser->name)->assertJsonPath('ratings.data.0.project.id', $project->id)->assertJsonMissing(['user_id' => $clientUser->id, 'rateable_id' => $engineer->id, 'phone' => '0550000000']);
    }

    public function test_only_completed_owned_projects_are_eligible_and_score_is_validated(): void
    {
        [$clientUser,,,$active] = $this->fixture(ProjectStatus::Active);
        $this->actingAs($clientUser)->postJson("/api/client/projects/{$active->id}/rating", ['score' => 5])->assertUnprocessable();
        $active->update(['status' => ProjectStatus::Completed]);
        foreach ([0, 6, -1, 'bad'] as $score) {
            $this->actingAs($clientUser)->postJson("/api/client/projects/{$active->id}/rating", ['score' => $score])->assertUnprocessable();
        } $this->actingAs($clientUser)->postJson("/api/client/projects/{$active->id}/rating", ['score' => 1, 'comment' => '   '])->assertCreated();
        $this->assertDatabaseHas('ratings', ['project_id' => $active->id, 'comment' => null]);
    }

    public function test_zero_legacy_and_project_bound_rating_histories_keep_a_safe_stable_envelope(): void
    {
        [$clientUser, $engineerUser, $engineer, $project] = $this->fixture();

        $this->actingAs($engineerUser)->getJson('/api/engineer/independent/ratings')
            ->assertOk()
            ->assertJsonPath('summary.average_rating', 0)
            ->assertJsonPath('summary.ratings_count', 0)
            ->assertJsonPath('ratings.total', 0)
            ->assertJsonCount(0, 'ratings.data');

        Rating::query()->create([
            'user_id' => $clientUser->id,
            'rateable_type' => $engineer->getMorphClass(),
            'rateable_id' => $engineer->id,
            'score' => 3,
        ]);

        $this->actingAs($engineerUser)->getJson('/api/engineer/independent/ratings')
            ->assertOk()
            ->assertJsonPath('summary.average_rating', 3)
            ->assertJsonPath('summary.ratings_count', 1)
            ->assertJsonPath('ratings.total', 0)
            ->assertJsonCount(0, 'ratings.data');

        $this->actingAs($clientUser)->postJson("/api/client/projects/{$project->id}/rating", ['score' => 5])
            ->assertCreated();

        $this->actingAs($engineerUser)->getJson('/api/engineer/independent/ratings')
            ->assertOk()
            ->assertJsonPath('summary.average_rating', 4)
            ->assertJsonPath('summary.ratings_count', 2)
            ->assertJsonPath('ratings.total', 1)
            ->assertJsonPath('ratings.data.0.project.id', $project->id)
            ->assertJsonPath('ratings.data.0.client.name', $clientUser->name);
    }
}
