<?php

namespace Tests\Feature;

use App\Enums\ProjectStatus;
use App\Enums\UserRole;
use App\Models\Contract;
use App\Models\Conversation;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\Notification;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class IndependentEngineerWorkspaceAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0:User,1:IndependentEngineer} */
    private function independent(bool $verified = false): array
    {
        $user = User::factory()->create(['role' => UserRole::Engineer, 'password' => Hash::make('CurrentPassword123!')]);
        $profile = IndependentEngineer::factory()->create(['user_id' => $user->id, 'is_verified' => $verified, 'status' => 'active', 'verification_status' => $verified ? 'approved' : 'not_submitted']);

        return [$user, $profile];
    }

    public function test_independent_engineer_can_access_while_other_workspace_states_are_rejected(): void
    {
        [$independent] = $this->independent();
        $this->actingAs($independent)->getJson('/api/engineer/independent/dashboard')->assertOk();
        $officeEngineer = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $officeEngineer->id, 'engineering_office_id' => EngineeringOffice::factory()->create()->id, 'full_name' => 'Office', 'status' => 'active']);
        $unresolved = User::factory()->create(['role' => UserRole::Engineer]);
        foreach ([$officeEngineer, $unresolved, User::factory()->create(['role' => UserRole::Client]), User::factory()->create(['role' => UserRole::Office]), User::factory()->create(['role' => UserRole::Admin])] as $user) {
            $this->actingAs($user)->getJson('/api/engineer/independent/dashboard')->assertForbidden();
        }
    }

    public function test_independent_dashboard_rejects_anonymous_users(): void
    {
        $this->getJson('/api/engineer/independent/dashboard')->assertUnauthorized();
    }

    public function test_profile_and_portfolio_persist_and_are_owned(): void
    {
        [$a,$profileA] = $this->independent();
        [$b] = $this->independent();
        $this->actingAs($a)->putJson('/api/engineer/independent/profile', ['headline' => 'Structural Engineer', 'availability' => 'busy', 'verification_status' => 'approved', 'role' => 'admin'])->assertOk();
        $this->assertDatabaseHas('independent_engineers', ['id' => $profileA->id, 'headline' => 'Structural Engineer', 'availability' => 'busy', 'verification_status' => 'not_submitted']);
        $create = $this->actingAs($a)->postJson('/api/engineer/independent/portfolio', ['title' => 'Tower', 'description' => 'Concrete design'])->assertCreated();
        $id = $create->json('portfolio.id');
        $this->actingAs($a)->putJson("/api/engineer/independent/portfolio/{$id}", ['title' => 'Updated Tower'])->assertOk();
        $this->assertDatabaseHas('independent_portfolios', ['id' => $id, 'title' => 'Updated Tower']);
        $this->actingAs($b)->deleteJson("/api/engineer/independent/portfolio/{$id}")->assertNotFound();
    }

    public function test_portfolio_management_uses_safe_owned_dtos(): void
    {
        [$a, $profile] = $this->independent();
        [$b] = $this->independent();
        $portfolio = $profile->portfolios()->create(['title' => 'School', 'description' => 'Safe summary', 'is_public' => false]);
        $this->actingAs($a)->getJson('/api/engineer/independent/portfolio')
            ->assertOk()->assertJsonPath('portfolios.data.0.title', 'School')
            ->assertJsonMissing(['independent_engineer_id' => $profile->id, 'created_at' => null, 'updated_at' => null]);
        $this->actingAs($a)->getJson('/api/engineer/independent/portfolio/'.$portfolio->id)->assertOk()->assertJsonPath('portfolio.is_public', false);
        $this->actingAs($b)->getJson('/api/engineer/independent/portfolio/'.$portfolio->id)->assertNotFound();
        $this->actingAs($b)->putJson('/api/engineer/independent/portfolio/'.$portfolio->id, ['title' => 'Other'])->assertNotFound();
    }

    public function test_verification_and_proposal_lifecycle_is_backend_gated(): void
    {
        [$unverified] = $this->independent();
        $request = ProjectRequest::factory()->create();
        $payload = ['project_request_id' => $request->id, 'amount' => 1200, 'timeline_days' => 14, 'valid_until' => now()->addWeek()->toDateString(), 'submit' => true];
        $this->actingAs($unverified)->postJson('/api/engineer/independent/proposals', $payload)->assertForbidden();
        $this->actingAs($unverified)->postJson('/api/engineer/independent/verification', ['note' => 'License evidence'])->assertOk();
        $this->assertDatabaseHas('independent_engineers', ['user_id' => $unverified->id, 'verification_status' => 'submitted']);
        [$verified,$profile] = $this->independent(true);
        $payload['project_request_id'] = ProjectRequest::factory()->create()->id;
        $this->actingAs($verified)->postJson('/api/engineer/independent/proposals', $payload)->assertCreated();
        $this->assertDatabaseHas('quotations', ['proposer_id' => $profile->id, 'status' => 'submitted']);
        $this->actingAs($verified)->postJson('/api/engineer/independent/proposals', $payload)->assertOk();
    }

    public function test_verification_submission_has_a_safe_response_and_enforces_state_rules(): void
    {
        [$user, $profile] = $this->independent();
        $this->actingAs($user)->postJson('/api/engineer/independent/verification', [])
            ->assertUnprocessable()->assertJsonValidationErrors('note');
        $response = $this->actingAs($user)->postJson('/api/engineer/independent/verification', ['note' => 'Professional license evidence'])
            ->assertOk()->assertExactJson(['status' => 'submitted', 'note' => 'Professional license evidence', 'approved' => false]);
        $this->actingAs($user)->postJson('/api/engineer/independent/verification', ['note' => 'Duplicate'])
            ->assertUnprocessable();
        $profile->update(['verification_status' => 'rejected']);
        $user->unsetRelation('independentEngineer');
        $this->actingAs($user)->postJson('/api/engineer/independent/verification', ['note' => 'Updated evidence'])
            ->assertOk()->assertJsonPath('status', 'submitted');
    }

    public function test_calendar_messages_notifications_and_security_are_personal(): void
    {
        [$a,$profileA] = $this->independent();
        [$b,$profileB] = $this->independent();
        $event = $this->actingAs($a)->postJson('/api/engineer/independent/calendar', ['title' => 'Client review', 'type' => 'meeting', 'starts_at' => now()->addDay()->utc()->toIso8601String()])->assertCreated()->json('event');
        $this->actingAs($b)->deleteJson('/api/engineer/independent/calendar/'.$event['id'])->assertNotFound();
        $this->actingAs($a)->deleteJson('/api/engineer/independent/calendar/'.$event['id'])->assertOk();
        $c = Conversation::create(['subject' => 'A']);
        $c->participants()->attach($a->id);
        $other = Conversation::create(['subject' => 'B']);
        $other->participants()->attach($b->id);
        $this->actingAs($a)->postJson('/api/engineer/independent/messages/'.$c->id, ['body' => 'Hello'])->assertCreated();
        $this->assertDatabaseHas('messages', ['conversation_id' => $c->id, 'sender_id' => $a->id]);
        $this->actingAs($a)->getJson('/api/engineer/independent/messages/'.$other->id)->assertNotFound();
        $n = Notification::factory()->create(['user_id' => $a->id]);
        $foreign = Notification::factory()->create(['user_id' => $b->id]);
        $this->actingAs($a)->getJson('/api/engineer/independent/notifications')->assertOk()
            ->assertJsonPath('notifications.data.0.id', $n->id)
            ->assertJsonMissing(['user_id' => $a->id, 'data' => [], 'created_at' => null, 'updated_at' => null]);
        $this->actingAs($a)->putJson('/api/engineer/independent/notifications/'.$n->id.'/read')->assertOk();
        $this->actingAs($a)->putJson('/api/engineer/independent/notifications/'.$foreign->id.'/read')->assertNotFound();
        $this->actingAs($a)->putJson('/api/engineer/independent/security/password', ['current_password' => 'wrong', 'password' => 'AnotherPassword123!', 'password_confirmation' => 'AnotherPassword123!'])->assertUnprocessable();
        $this->actingAs($a)->putJson('/api/engineer/independent/settings', ['timezone' => 'Africa/Algiers'])->assertOk();
        $this->assertDatabaseHas('independent_engineer_settings', ['user_id' => $a->id, 'timezone' => 'Africa/Algiers']);
    }

    public function test_accepted_proposal_projects_contracts_invoices_documents_and_analytics_are_scoped(): void
    {
        [$a,$profileA] = $this->independent(true);
        [$b] = $this->independent(true);
        $request = ProjectRequest::factory()->create();
        $proposal = Quotation::create(['project_request_id' => $request->id, 'proposer_type' => IndependentEngineer::class, 'proposer_id' => $profileA->id, 'amount' => 1000, 'timeline_days' => 10, 'status' => 'accepted', 'valid_until' => now()->addDay()]);
        $project = Project::factory()->create(['project_request_id' => $request->id, 'progress' => 20, 'status' => ProjectStatus::Active]);
        $contract = Contract::create(['project_id' => $project->id, 'quotation_id' => $proposal->id, 'total_amount' => 1000, 'status' => 'active']);
        $this->actingAs($a)->getJson('/api/engineer/independent/projects/'.$project->id)->assertOk();
        $this->actingAs($b)->getJson('/api/engineer/independent/projects/'.$project->id)->assertNotFound();
        $this->actingAs($a)->putJson('/api/engineer/independent/projects/'.$project->id.'/progress', ['progress' => 55, 'note' => 'Progress'])->assertOk();
        $this->assertDatabaseHas('projects', ['id' => $project->id, 'progress' => 55]);
        $this->assertDatabaseHas('project_activities', ['project_id' => $project->id, 'actor_id' => $a->id]);
        $this->actingAs($a)->putJson('/api/engineer/independent/projects/'.$project->id.'/progress', ['progress' => 101])->assertUnprocessable();
        $this->actingAs($a)->getJson('/api/engineer/independent/contracts/'.$contract->id)->assertOk();
        $this->actingAs($b)->getJson('/api/engineer/independent/contracts/'.$contract->id)->assertNotFound();
        $this->actingAs($a)->getJson('/api/engineer/independent/contracts')->assertOk()
            ->assertJsonPath('contracts.data.0.id', $contract->id)
            ->assertJsonMissing(['user_id' => $a->id, 'quotation_id' => $proposal->id, 'email' => $a->email]);
        $created = $this->actingAs($a)->postJson('/api/engineer/independent/financial/invoices', ['contract_id' => $contract->id, 'subtotal' => 1000, 'tax' => 100, 'due_at' => now()->addWeek()->toDateString()])->assertCreated();
        $invoiceId = $created->json('invoice.id');
        $this->assertDatabaseHas('invoices', ['id' => $invoiceId, 'contract_id' => $contract->id, 'total' => 1100]);
        $this->actingAs($b)->getJson('/api/engineer/independent/financial/invoices/'.$invoiceId)->assertNotFound();
        $attachment = $profileA->attachments()->create([
            'uploaded_by' => $a->id,
            'category' => 'technical',
            'disk' => 'local',
            'path' => 'independent-documents/'.$profileA->id.'/document.pdf',
            'original_name' => 'document.pdf',
            'mime_type' => 'application/pdf',
            'size' => 1,
        ]);
        $this->actingAs($a)->getJson('/api/engineer/independent/documents/'.$attachment->id)->assertOk()->assertJsonMissingPath('document.path');
        $this->actingAs($b)->getJson('/api/engineer/independent/documents/'.$attachment->id)->assertNotFound();
        $this->actingAs($a)->getJson('/api/engineer/independent/analytics')->assertOk()
            ->assertJsonPath('overview.active_projects', 1)
            ->assertJsonPath('financial.contracted_value', '1000.00');
    }
}
