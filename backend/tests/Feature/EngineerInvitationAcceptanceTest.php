<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Enums\ContractStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Models\Attachment;
use App\Models\Client;
use App\Models\Contract;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\EngineerInvitation;
use App\Models\IndependentEngineer;
use App\Models\Invoice;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class EngineerInvitationAcceptanceTest extends TestCase
{
    use RefreshDatabase;

    private function invitation(array $attributes = []): array
    {
        $office = EngineeringOffice::factory()->create();
        $token = 'EngineerSetupToken1234567890';
        $invitation = EngineerInvitation::forceCreate($attributes + [
            'engineering_office_id' => $office->id,
            'invited_by' => $office->user_id,
            'name' => 'Invited Engineer',
            'email' => 'invited@example.test',
            'specialization' => 'Civil Engineering',
            'phone' => '0550000000',
            'token_hash' => hash('sha256', $token),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        return [$office, $invitation, $token];
    }

    public function test_valid_pending_invitation_can_be_inspected_without_security_fields(): void
    {
        [$office, $invitation, $token] = $this->invitation();

        $this->getJson('/api/engineer-invitations/'.$token)
            ->assertOk()
            ->assertJsonPath('invitation.name', $invitation->name)
            ->assertJsonPath('invitation.email', $invitation->email)
            ->assertJsonPath('invitation.office_name', $office->name)
            ->assertJsonMissingPath('invitation.token_hash')
            ->assertJsonMissingPath('invitation.engineering_office_id')
            ->assertJsonMissingPath('invitation.invited_by');
    }

    public function test_invalid_expired_and_cancelled_tokens_are_not_usable(): void
    {
        [, $expired, $expiredToken] = $this->invitation(['email' => 'expired@example.test', 'expires_at' => now()->subSecond()]);
        [, $cancelled, $cancelledToken] = $this->invitation(['email' => 'cancelled@example.test', 'status' => 'cancelled', 'cancelled_at' => now()]);

        $this->getJson('/api/engineer-invitations/unknown-token')->assertNotFound();
        $this->getJson('/api/engineer-invitations/'.$expiredToken)->assertGone();
        $this->getJson('/api/engineer-invitations/'.$cancelledToken)->assertGone();
        $this->postJson('/api/engineer-invitations/'.$expiredToken.'/accept', $this->passwordPayload())->assertGone();
        $this->postJson('/api/engineer-invitations/'.$cancelledToken.'/accept', $this->passwordPayload())->assertGone();
    }

    public function test_invitation_acceptance_creates_only_an_office_engineer_account(): void
    {
        [$office, $invitation, $token] = $this->invitation();

        $this->postJson('/api/engineer-invitations/'.$token.'/accept', $this->passwordPayload())
            ->assertCreated()
            ->assertJsonPath('user.role', UserRole::Engineer->value)
            ->assertJsonPath('engineer.workspace', 'office')
            ->assertJsonMissingPath('token_hash');

        $user = User::query()->where('email', $invitation->email)->firstOrFail();
        $this->assertTrue(Hash::check('StrongPassword1', $user->password));
        $this->assertDatabaseHas('engineers', [
            'user_id' => $user->id,
            'engineering_office_id' => $office->id,
            'full_name' => $invitation->name,
            'specialization' => $invitation->specialization,
            'phone' => $invitation->phone,
            'status' => 'active',
        ]);
        $this->assertDatabaseCount('office_engineers', 0);
        $this->assertDatabaseHas('engineer_invitations', ['id' => $invitation->id, 'status' => 'accepted']);
        $this->assertNotNull($invitation->fresh()->accepted_at);
        $this->assertDatabaseMissing('engineer_invitations', ['token_hash' => $token]);

        $this->postJson('/api/engineer-invitations/'.$token.'/accept', $this->passwordPayload())->assertConflict();
        $this->getJson('/api/engineer-invitations/'.$token)->assertConflict();
        $this->postJson('/api/login', ['email' => $invitation->email, 'password' => 'StrongPassword1'])
            ->assertOk()
            ->assertJsonPath('user.role', UserRole::Engineer->value)
            ->assertJsonPath('user.engineer_workspace', 'office');
    }

    public function test_acceptance_validates_password_and_preserves_pending_invitation_on_conflict(): void
    {
        [, $invitation, $token] = $this->invitation();

        $this->postJson('/api/engineer-invitations/'.$token.'/accept', ['password' => 'StrongPassword1'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('password');

        User::factory()->create(['email' => $invitation->email, 'role' => UserRole::Client]);
        $this->postJson('/api/engineer-invitations/'.$token.'/accept', $this->passwordPayload())->assertConflict();

        $this->assertDatabaseHas('engineer_invitations', ['id' => $invitation->id, 'status' => 'pending']);
        $this->assertDatabaseCount('users', 2);
        $this->postJson('/api/engineer-invitations/invalid-token/accept', $this->passwordPayload())->assertNotFound();
    }

    public function test_failed_engineer_creation_rolls_back_the_user_and_keeps_the_invitation_pending(): void
    {
        [, $invitation, $token] = $this->invitation();
        $originalDispatcher = clone Engineer::getEventDispatcher();
        Engineer::creating(fn () => throw new \RuntimeException('Engineer creation failed.'));

        try {
            $this->withoutExceptionHandling()->postJson('/api/engineer-invitations/'.$token.'/accept', $this->passwordPayload());
        } catch (\RuntimeException) {
            // The action deliberately lets unexpected persistence errors bubble after rollback.
        } finally {
            Engineer::setEventDispatcher($originalDispatcher);
        }

        $this->assertDatabaseMissing('users', ['email' => $invitation->email]);
        $this->assertDatabaseHas('engineer_invitations', ['id' => $invitation->id, 'status' => 'pending']);
        $this->assertNull($invitation->fresh()->accepted_at);
    }

    public function test_accepting_an_office_invitation_preserves_and_does_not_transfer_independent_history(): void
    {
        $user = User::factory()->create(['role' => UserRole::Engineer]);
        $independent = IndependentEngineer::factory()->create(['user_id' => $user->id, 'status' => 'active']);
        $officeProfile = Engineer::query()->create(['user_id' => $user->id, 'full_name' => $user->name, 'status' => 'active']);
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $proposal = Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => IndependentEngineer::class,
            'proposer_id' => $independent->id,
            'status' => QuotationStatus::Accepted,
        ]);
        $project = Project::factory()->create(['project_request_id' => $request->id, 'client_id' => $client->id, 'status' => ProjectStatus::Active]);
        $contract = Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $proposal->id, 'status' => ContractStatus::Active]);
        $invoice = Invoice::factory()->create(['contract_id' => $contract->id]);
        $document = Attachment::query()->create([
            'attachable_type' => $independent->getMorphClass(),
            'attachable_id' => $independent->id,
            'uploaded_by' => $user->id,
            'category' => 'technical',
            'disk' => 'local',
            'path' => 'independent-documents/'.$independent->id.'/history.pdf',
            'original_name' => 'history.pdf',
            'mime_type' => 'application/pdf',
            'size' => 1,
        ]);
        \Illuminate\Support\Facades\Storage::fake('local');
        \Illuminate\Support\Facades\Storage::disk('local')->put($document->path, 'private document');
        $conversation = \App\Models\Conversation::create(['subject' => 'Private client work']);
        $conversation->participants()->attach([$user->id, $client->user_id]);
        [$office, $invitation, $token] = $this->invitation(['email' => $user->email]);

        $this->actingAs($user)->postJson('/api/engineer-invitations/'.$token.'/accept', ['policy_acknowledged' => true])
            ->assertCreated()
            ->assertJsonPath('user.role', UserRole::Engineer->value)
            ->assertJsonPath('engineer.workspace', 'office');

        $this->assertDatabaseHas('engineers', ['id' => $officeProfile->id, 'user_id' => $user->id, 'engineering_office_id' => $office->id]);
        $this->assertDatabaseHas('independent_engineers', ['id' => $independent->id, 'user_id' => $user->id]);
        $this->assertDatabaseHas('quotations', ['id' => $proposal->id, 'proposer_type' => IndependentEngineer::class, 'proposer_id' => $independent->id]);
        $this->assertDatabaseHas('projects', ['id' => $project->id]);
        $this->assertDatabaseHas('contracts', ['id' => $contract->id, 'project_id' => $project->id, 'quotation_id' => $proposal->id]);
        $this->assertDatabaseHas('invoices', ['id' => $invoice->id, 'contract_id' => $contract->id]);
        $this->assertDatabaseHas('attachments', ['id' => $document->id, 'attachable_type' => $independent->getMorphClass(), 'attachable_id' => $independent->id]);
        $this->assertSame('office', $user->fresh()->engineerWorkspace()->value);

        $this->actingAs($user)->getJson('/api/engineer/independent/projects/'.$project->id)->assertOk();
        $this->actingAs($user)->getJson('/api/engineer/independent/contracts/'.$contract->id)->assertOk();
        $this->actingAs($user)->getJson('/api/engineer/independent/documents/'.$document->id.'/download')->assertOk();
        $this->actingAs($user)->getJson('/api/engineer/independent/messages/'.$conversation->id)->assertOk();
        $this->actingAs($office->user)->getJson('/api/office/messages/'.$conversation->id)->assertNotFound();
        $this->actingAs($user)->getJson('/api/engineer/independent/financial/invoices/'.$invoice->id)->assertOk();
        $newRequest = ProjectRequest::factory()->create();
        $this->actingAs($user)->getJson('/api/engineer/independent/requests/'.$newRequest->id)->assertNotFound();
        $requests = $this->actingAs($user)->getJson('/api/engineer/independent/requests')->assertOk()->json('requests.data');
        $this->assertNotContains($newRequest->id, array_column($requests, 'id'));
        $this->actingAs($user)->postJson('/api/engineer/independent/proposals', [])->assertForbidden();
        $this->actingAs($user)->getJson('/api/engineer/office/projects/'.$project->id)->assertNotFound();
        $this->actingAs($user)->getJson('/api/engineer/office/projects')->assertOk()->assertJsonPath('projects.total', 0);
        $this->actingAs($office->user)->getJson('/api/office/projects/'.$project->id)->assertNotFound();
        $this->actingAs($office->user)->deleteJson('/api/office/engineers/'.$officeProfile->id.'/membership')->assertOk();
        $this->actingAs($user)->getJson('/api/engineer/office/projects')->assertForbidden();
        $this->actingAs($user)->getJson('/api/engineer/independent/projects/'.$project->id)->assertOk();
        $this->assertSame('independent', $user->fresh()->engineerWorkspace()->value);
    }

    private function passwordPayload(): array
    {
        return ['password' => 'StrongPassword1', 'password_confirmation' => 'StrongPassword1'];
    }
}
