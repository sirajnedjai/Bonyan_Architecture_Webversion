<?php

namespace Tests\Feature;

use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Client;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class IndependentEngineerProjectRequestsTest extends TestCase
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

    /** @return array<string, mixed> */
    private function proposalPayload(ProjectRequest $request, bool $submit = true): array
    {
        return [
            'project_request_id' => $request->id,
            'amount' => '250000.00',
            'timeline_days' => 30,
            'summary' => 'Safe proposal summary.',
            'methodology' => 'Safe proposal methodology.',
            'valid_until' => today()->addDays(14)->toDateString(),
            'submit' => $submit,
        ];
    }

    public function test_request_list_is_safe_paginated_searchable_and_dashboard_consistent(): void
    {
        [$user, $engineer] = $this->engineer();
        $client = Client::factory()->create(['phone' => '0550000000', 'address' => 'Private address']);
        $category = Category::factory()->create(['name' => 'Structural Engineering']);
        $request = ProjectRequest::factory()->create([
            'client_id' => $client->id,
            'category_id' => $category->id,
            'title' => 'Villa structural design',
            'budget' => '250000.00',
            'created_at' => now()->addMinute(),
        ]);
        Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => IndependentEngineer::class,
            'proposer_id' => $engineer->id,
            'status' => QuotationStatus::Submitted,
        ]);
        $awarded = ProjectRequest::factory()->create();
        Project::factory()->create(['project_request_id' => $awarded->id]);
        foreach (range(1, 20) as $_) {
            ProjectRequest::factory()->create(['category_id' => $category->id]);
        }

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/requests?search=Villa&category_id='.$category->id)
            ->assertOk()
            ->assertJsonPath('currency', 'DZD')
            ->assertJsonPath('can_submit_proposal', true)
            ->assertJsonPath('requests.per_page', 20)
            ->assertJsonPath('requests.data.0.id', $request->id)
            ->assertJsonPath('requests.data.0.budget', '250000.00')
            ->assertJsonPath('requests.data.0.request_state', 'receiving_proposals')
            ->assertJsonPath('requests.data.0.your_proposal.status', 'submitted');
        $response->assertJsonMissing(['email' => $client->user->email, 'phone' => '0550000000', 'address' => 'Private address']);
        $this->assertArrayNotHasKey('user_id', $response->json('requests.data.0.client'));
        $this->assertArrayNotHasKey('proposer_id', $response->json('requests.data.0.your_proposal'));

        $this->actingAs($user)->getJson('/api/engineer/independent/requests?category_id=999999')->assertUnprocessable();
        $this->actingAs($user)->getJson('/api/engineer/independent/requests?search=0550000000')->assertJsonCount(0, 'requests.data');
        $this->actingAs($user)->getJson('/api/engineer/independent/requests?page=2')->assertOk()->assertJsonPath('requests.current_page', 2);
        $this->actingAs($user)->getJson('/api/engineer/independent/dashboard')->assertJsonPath('metrics.available_requests', 21);
    }

    public function test_request_detail_keeps_awarded_history_only_for_own_proposal_and_never_exposes_private_client_data(): void
    {
        [$winnerUser, $winner] = $this->engineer();
        [, $loser] = $this->engineer();
        [$outsider] = $this->engineer();
        $client = Client::factory()->create(['phone' => '0550000000', 'address' => 'Private address']);
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $winnerProposal = Quotation::factory()->create(['project_request_id' => $request->id, 'proposer_type' => IndependentEngineer::class, 'proposer_id' => $winner->id, 'status' => QuotationStatus::Accepted]);
        $loserProposal = Quotation::factory()->create(['project_request_id' => $request->id, 'proposer_type' => IndependentEngineer::class, 'proposer_id' => $loser->id, 'status' => QuotationStatus::Rejected, 'amount' => 999999, 'methodology' => 'Winner-private']);
        $project = Project::factory()->create(['project_request_id' => $request->id, 'title' => 'Awarded Villa', 'status' => ProjectStatus::Pending]);

        $winnerResponse = $this->actingAs($winnerUser)->getJson('/api/engineer/independent/requests/'.$request->id)
            ->assertOk()
            ->assertJsonPath('request.request_state', 'awarded')
            ->assertJsonPath('your_proposal.id', $winnerProposal->id);
        $winnerResponse->assertJsonMissing(['email' => $client->user->email, 'phone' => '0550000000', 'address' => 'Private address', 'amount' => '999999.00', 'methodology' => 'Winner-private']);
        $this->actingAs($winnerUser)->getJson('/api/engineer/independent/proposals/'.$winnerProposal->id)
            ->assertOk()
            ->assertJsonPath('proposal.project.id', $project->id)
            ->assertJsonPath('proposal.project.title', 'Awarded Villa');

        $this->actingAs($outsider)->getJson('/api/engineer/independent/requests/'.$request->id)->assertNotFound();
        $this->actingAs($winnerUser)->getJson('/api/engineer/independent/proposals/'.$loserProposal->id)->assertNotFound();
        $this->assertDatabaseHas('projects', ['id' => $project->id, 'project_request_id' => $request->id]);
    }

    public function test_proposals_are_safe_owned_and_preserve_submitted_status_when_edited(): void
    {
        [$user, $engineer] = $this->engineer();
        [, $otherEngineer] = $this->engineer();
        $request = ProjectRequest::factory()->create();
        $response = $this->actingAs($user)->postJson('/api/engineer/independent/proposals', $this->proposalPayload($request))
            ->assertCreated()
            ->assertJsonPath('currency', 'DZD')
            ->assertJsonPath('proposal.status', 'submitted')
            ->assertJsonPath('proposal.amount', '250000.00');
        $proposalId = $response->json('proposal.id');
        $response->assertJsonMissingPath('proposal.proposer_id')->assertJsonMissingPath('proposal.proposer_type')->assertJsonMissingPath('proposal.project_request_id');

        $edited = $this->proposalPayload($request, false);
        $edited['amount'] = '275000.00';
        $this->actingAs($user)->postJson('/api/engineer/independent/proposals', $edited)
            ->assertOk()
            ->assertJsonPath('proposal.id', $proposalId)
            ->assertJsonPath('proposal.status', 'submitted')
            ->assertJsonPath('proposal.amount', '275000.00');
        $this->assertDatabaseCount('quotations', 1);

        $foreign = Quotation::factory()->create(['proposer_type' => IndependentEngineer::class, 'proposer_id' => $otherEngineer->id]);
        $this->actingAs($user)->getJson('/api/engineer/independent/proposals/'.$foreign->id)->assertNotFound();
        $this->actingAs($user)->getJson('/api/engineer/independent/proposals')->assertOk()->assertJsonMissing(['id' => $foreign->id]);
    }

    public function test_drafts_submit_and_expired_accepted_or_rejected_proposals_are_not_editable(): void
    {
        [$user, $engineer] = $this->engineer();
        $draftRequest = ProjectRequest::factory()->create();
        $this->actingAs($user)->postJson('/api/engineer/independent/proposals', $this->proposalPayload($draftRequest, false))
            ->assertCreated()
            ->assertJsonPath('proposal.status', 'draft');
        $this->actingAs($user)->postJson('/api/engineer/independent/proposals', $this->proposalPayload($draftRequest, true))
            ->assertOk()
            ->assertJsonPath('proposal.status', 'submitted');

        foreach ([QuotationStatus::Accepted, QuotationStatus::Rejected] as $status) {
            $request = ProjectRequest::factory()->create();
            Quotation::factory()->create(['project_request_id' => $request->id, 'proposer_type' => IndependentEngineer::class, 'proposer_id' => $engineer->id, 'status' => $status]);
            $this->actingAs($user)->postJson('/api/engineer/independent/proposals', $this->proposalPayload($request))->assertUnprocessable();
        }
        $expiredRequest = ProjectRequest::factory()->create();
        $expired = Quotation::factory()->create(['project_request_id' => $expiredRequest->id, 'proposer_type' => IndependentEngineer::class, 'proposer_id' => $engineer->id, 'status' => QuotationStatus::Submitted, 'valid_until' => today()->subDay()]);
        $this->actingAs($user)->getJson('/api/engineer/independent/proposals/'.$expired->id)
            ->assertOk()
            ->assertJsonPath('proposal.status', 'expired')
            ->assertJsonPath('proposal.can_edit', false);
        $this->actingAs($user)->postJson('/api/engineer/independent/proposals', $this->proposalPayload($expiredRequest))->assertUnprocessable();
        $this->actingAs($user)->postJson('/api/engineer/independent/proposals', array_replace($this->proposalPayload(ProjectRequest::factory()->create()), ['valid_until' => today()->subDay()->toDateString()]))->assertUnprocessable();
    }

    public function test_unverified_and_other_workspaces_cannot_mutate_or_access_independent_request_routes(): void
    {
        [$unverified] = $this->engineer(false);
        $request = ProjectRequest::factory()->create();
        $this->actingAs($unverified)->getJson('/api/engineer/independent/requests/'.$request->id)->assertOk()->assertJsonPath('can_submit_proposal', false);
        $this->actingAs($unverified)->postJson('/api/engineer/independent/proposals', $this->proposalPayload($request))->assertForbidden();

        $officeEngineer = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $officeEngineer->id, 'engineering_office_id' => EngineeringOffice::factory()->create()->id, 'full_name' => 'Office engineer', 'status' => 'active']);
        foreach ([$officeEngineer, User::factory()->create(['role' => UserRole::Client]), User::factory()->create(['role' => UserRole::Office]), User::factory()->create(['role' => UserRole::Admin]), User::factory()->create(['role' => UserRole::Engineer])] as $user) {
            $this->actingAs($user)->getJson('/api/engineer/independent/requests')->assertForbidden();
        }
        Auth::logout();
        $this->getJson('/api/engineer/independent/requests')->assertUnauthorized();
    }
}
