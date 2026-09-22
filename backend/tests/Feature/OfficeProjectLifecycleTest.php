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
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeProjectLifecycleTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{project: Project, contract: Contract, office: EngineeringOffice} */
    private function projectFor(EngineeringOffice $office, ProjectStatus $status = ProjectStatus::Pending): array
    {
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $project = Project::factory()->create(['project_request_id' => $request->id, 'client_id' => $client->id, 'category_id' => $request->category_id, 'status' => $status, 'progress' => 45]);
        $quotation = Quotation::factory()->create(['project_request_id' => $request->id, 'proposer_type' => EngineeringOffice::class, 'proposer_id' => $office->id, 'status' => QuotationStatus::Accepted]);
        $contract = Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $quotation->id, 'status' => $status === ProjectStatus::Pending ? ContractStatus::Pending : ContractStatus::Active, 'total_amount' => '1000.00']);

        return compact('project', 'contract', 'office');
    }

    public function test_pending_can_start_and_synchronizes_contract_and_activity(): void
    {
        $data = $this->projectFor(EngineeringOffice::factory()->create());

        $this->actingAs($data['office']->user)->patchJson("/api/office/projects/{$data['project']->id}/status", ['status' => 'active'])
            ->assertOk()->assertJsonPath('project.status', 'active');

        $this->assertDatabaseHas('projects', ['id' => $data['project']->id, 'status' => 'active']);
        $this->assertDatabaseHas('contracts', ['id' => $data['contract']->id, 'status' => 'active']);
        $this->assertDatabaseHas('project_activities', ['project_id' => $data['project']->id, 'actor_id' => $data['office']->user_id, 'type' => 'project_activated']);
    }

    public function test_active_hold_resume_complete_and_cancel_rules_are_centralized(): void
    {
        $data = $this->projectFor(EngineeringOffice::factory()->create(), ProjectStatus::Active);
        $user = $data['office']->user;
        $this->actingAs($user)->patchJson("/api/office/projects/{$data['project']->id}/status", ['status' => 'on_hold'])->assertOk();
        $this->actingAs($user)->patchJson("/api/office/projects/{$data['project']->id}/status", ['status' => 'active'])->assertOk();
        $this->actingAs($user)->patchJson("/api/office/projects/{$data['project']->id}/status", ['status' => 'completed'])->assertOk();
        $this->assertDatabaseHas('projects', ['id' => $data['project']->id, 'status' => 'completed', 'progress' => 100]);
        $this->assertDatabaseHas('contracts', ['id' => $data['contract']->id, 'status' => 'completed']);
        $this->actingAs($user)->patchJson("/api/office/projects/{$data['project']->id}/status", ['status' => 'active'])->assertUnprocessable();
    }

    public function test_cancel_preserves_progress_and_payments_but_zeros_outstanding_and_blocks_future_payment(): void
    {
        $data = $this->projectFor(EngineeringOffice::factory()->create(), ProjectStatus::Active);
        Payment::create(['contract_id' => $data['contract']->id, 'reference' => 'LIFECYCLE-PAY-1', 'amount' => '300.00', 'status' => PaymentStatus::Paid, 'paid_at' => now()]);

        $this->actingAs($data['office']->user)->patchJson("/api/office/projects/{$data['project']->id}/status", ['status' => 'cancelled'])->assertOk();
        $this->assertDatabaseHas('projects', ['id' => $data['project']->id, 'status' => 'cancelled', 'progress' => 45]);
        $this->assertDatabaseHas('contracts', ['id' => $data['contract']->id, 'status' => 'cancelled']);
        $this->assertDatabaseHas('payments', ['reference' => 'LIFECYCLE-PAY-1']);
        $this->actingAs($data['office']->user)->getJson("/api/office/projects/{$data['project']->id}")
            ->assertOk()->assertJsonPath('project.contract.financial.outstanding_amount', '0.00');
        $this->actingAs($data['office']->user)->postJson("/api/office/contracts/{$data['contract']->id}/payments", ['amount' => '1.00', 'paid_at' => now()->toIso8601String(), 'payment_method' => 'cash'])->assertUnprocessable();
    }

    public function test_invalid_transition_and_cross_office_and_other_roles_are_blocked(): void
    {
        $data = $this->projectFor(EngineeringOffice::factory()->create());
        $path = "/api/office/projects/{$data['project']->id}/status";
        $this->actingAs($data['office']->user)->patchJson($path, ['status' => 'completed'])->assertUnprocessable();
        $this->actingAs(EngineeringOffice::factory()->create()->user)->patchJson($path, ['status' => 'active'])->assertNotFound();
        $this->actingAs(User::factory()->create(['role' => UserRole::Client]))->patchJson($path, ['status' => 'active'])->assertForbidden();
        $this->actingAs(User::factory()->create(['role' => UserRole::Engineer]))->patchJson($path, ['status' => 'active'])->assertForbidden();
        $this->patchJson($path, ['status' => 'active'])->assertForbidden();
        $this->actingAs($data['office']->user)->patchJson($path, ['status' => 'not-real'])->assertUnprocessable();
    }

    public function test_detail_exposes_only_canonical_allowed_transitions(): void
    {
        $data = $this->projectFor(EngineeringOffice::factory()->create());
        $this->actingAs($data['office']->user)->getJson("/api/office/projects/{$data['project']->id}")
            ->assertOk()->assertJsonPath('project.allowed_transitions', ['active', 'cancelled']);
    }
}
