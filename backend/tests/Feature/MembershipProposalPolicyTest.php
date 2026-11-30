<?php

namespace Tests\Feature;

use App\Actions\AcceptEngineerInvitationAction;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MembershipProposalPolicyTest extends TestCase
{
    use RefreshDatabase;

    private function setupProposal(): array
    {
        $user = User::factory()->create(['role' => UserRole::Engineer]);
        $profile = IndependentEngineer::factory()->create(['user_id' => $user->id, 'is_verified' => true, 'status' => 'active']);
        $office = EngineeringOffice::factory()->create();
        $membership = Engineer::query()->create(['user_id' => $user->id, 'full_name' => $user->name, 'engineering_office_id' => $office->id]);
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $proposal = Quotation::factory()->create(['project_request_id' => $request->id, 'proposer_type' => IndependentEngineer::class, 'proposer_id' => $profile->id, 'status' => QuotationStatus::Submitted, 'submitted_at' => now()->subDay(), 'valid_until' => today()->addDay()]);
        return [$user, $membership, $client, $proposal];
    }

    public function test_acknowledgement_and_pre_affiliation_submission_are_required_for_client_acceptance(): void
    {
        [$user, $membership, $client, $proposal] = $this->setupProposal();
        $this->actingAs($client->user)->postJson('/api/client/proposals/'.$proposal->id.'/accept')->assertConflict();
        $membership->forceFill(['membership_policy_acknowledged_at' => now(), 'membership_policy_version' => AcceptEngineerInvitationAction::POLICY_VERSION])->save();
        $proposal->update(['submitted_at' => now()->addDay()]);
        $this->actingAs($client->user)->postJson('/api/client/proposals/'.$proposal->id.'/accept')->assertConflict();
        $proposal->update(['submitted_at' => now()->subDay(), 'valid_until' => today()->subDay()]);
        $this->actingAs($client->user)->postJson('/api/client/proposals/'.$proposal->id.'/accept')->assertUnprocessable();
        $proposal->update(['valid_until' => today()->addDay()]);
        $this->actingAs($client->user)->postJson('/api/client/proposals/'.$proposal->id.'/accept')->assertCreated();
    }

    public function test_affiliated_engineer_can_withdraw_own_submitted_proposal(): void
    {
        [$user, $membership, $client, $proposal] = $this->setupProposal();
        $this->actingAs($user)->postJson('/api/engineer/independent/proposals/'.$proposal->id.'/withdraw')->assertOk();
        $this->assertDatabaseHas('quotations', ['id' => $proposal->id, 'status' => 'withdrawn']);
        $this->actingAs($client->user)->postJson('/api/client/proposals/'.$proposal->id.'/accept')->assertUnprocessable();
        $this->actingAs($user)->postJson('/api/engineer/independent/proposals/'.$proposal->id.'/withdraw')->assertConflict();
    }
}
