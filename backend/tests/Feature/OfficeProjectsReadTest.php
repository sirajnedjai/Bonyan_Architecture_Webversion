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
use App\Models\OfficeCalendarEvent;
use App\Models\OfficeDocument;
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectMilestone;
use App\Models\ProjectRequest;
use App\Models\ProjectTask;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeProjectsReadTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{office: EngineeringOffice, client: Client, request: ProjectRequest, project: Project, contract: Contract} */
    private function officeProject(EngineeringOffice $office, array $projectAttributes = []): array
    {
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $project = Project::factory()->create([
            'project_request_id' => $request->id,
            'client_id' => $client->id,
            'category_id' => $request->category_id,
            'title' => 'Office Tower Design',
            'status' => ProjectStatus::Active,
            'starts_at' => now()->subDays(10),
            'ends_at' => now()->addDays(30),
            'progress' => 35,
            ...$projectAttributes,
        ]);
        $quotation = Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => EngineeringOffice::class,
            'proposer_id' => $office->id,
            'amount' => '1500000.00',
            'timeline_days' => 120,
            'summary' => 'Accepted office proposal.',
            'methodology' => 'Structural delivery plan.',
            'submitted_at' => now()->subDays(3),
            'status' => QuotationStatus::Accepted,
        ]);
        $contract = Contract::factory()->create([
            'project_id' => $project->id,
            'quotation_id' => $quotation->id,
            'status' => ContractStatus::Active,
            'total_amount' => '1500000.00',
        ]);

        return compact('office', 'client', 'request', 'project', 'contract');
    }

    public function test_office_list_is_scoped_resource_backed_and_supports_safe_search_filter_and_pagination(): void
    {
        $office = EngineeringOffice::factory()->create();
        $mine = $this->officeProject($office);
        $mine['client']->user->update(['name' => 'Amina Contract Client']);
        $otherOffice = EngineeringOffice::factory()->create();
        $other = $this->officeProject($otherOffice, ['title' => 'Other Office Project']);
        $engineerUser = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = Engineer::create(['user_id' => $engineerUser->id, 'engineering_office_id' => $office->id, 'full_name' => $engineerUser->name, 'status' => 'active']);
        $mine['project']->engineers()->attach($engineer->id, ['assignment_role' => 'Lead Engineer']);
        Payment::create(['contract_id' => $mine['contract']->id, 'reference' => 'PAY-OWN-1', 'amount' => '400000.00', 'status' => PaymentStatus::Paid, 'paid_at' => now()]);
        Payment::create(['contract_id' => $mine['contract']->id, 'reference' => 'PAY-OWN-PENDING', 'amount' => '100000.00', 'status' => PaymentStatus::Pending]);

        $response = $this->actingAs($office->user)->getJson('/api/office/projects?search=Amina%20Contract%20Client&status=active');
        $response->assertOk()
            ->assertJsonPath('projects.data.0.id', $mine['project']->id)
            ->assertJsonPath('projects.data.0.client.name', 'Amina Contract Client')
            ->assertJsonPath('projects.data.0.assigned_engineers_count', 1)
            ->assertJsonPath('projects.data.0.contract.total_amount', '1500000.00')
            ->assertJsonPath('projects.data.0.financial.recorded_payments', '400000.00')
            ->assertJsonPath('projects.data.0.financial.outstanding_amount', '1100000.00')
            ->assertJsonMissing(['title' => 'Other Office Project'])
            ->assertJsonMissingPath('projects.data.0.description')
            ->assertJsonMissingPath('projects.data.0.client.email')
            ->assertJsonStructure(['projects' => ['data', 'current_page', 'last_page', 'per_page', 'total']]);

        $this->actingAs($office->user)->getJson('/api/office/projects?search=Office%20Tower')
            ->assertOk()->assertJsonPath('projects.data.0.id', $mine['project']->id);
        $this->actingAs($office->user)->getJson('/api/office/projects?status=not-a-project-status')->assertUnprocessable();

        foreach (range(1, 12) as $index) {
            $this->officeProject($office, ['title' => "Paged Project {$index}"]);
        }
        $this->actingAs($office->user)->getJson('/api/office/projects?page=2')
            ->assertOk()->assertJsonPath('projects.current_page', 2)->assertJsonPath('projects.per_page', 12);
    }

    public function test_office_admin_can_view_a_scoped_project_detail_with_safe_related_summaries_and_history(): void
    {
        $office = EngineeringOffice::factory()->create();
        $data = $this->officeProject($office);
        $engineerUser = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = Engineer::create(['user_id' => $engineerUser->id, 'engineering_office_id' => $office->id, 'full_name' => 'Nora Engineer', 'specialization' => 'Structural', 'is_available' => true, 'status' => 'active']);
        $data['project']->engineers()->attach($engineer->id, ['assignment_role' => 'Lead Structural Engineer']);
        Payment::create(['contract_id' => $data['contract']->id, 'reference' => 'PAY-DETAIL-1', 'amount' => '600000.00', 'status' => PaymentStatus::Paid, 'paid_at' => now()]);
        ProjectTask::create(['project_id' => $data['project']->id, 'title' => 'Review drawings', 'status' => 'completed']);
        ProjectTask::create(['project_id' => $data['project']->id, 'title' => 'Issue plans', 'status' => 'in_progress']);
        ProjectMilestone::create(['project_id' => $data['project']->id, 'title' => 'Design review', 'status' => 'completed']);
        OfficeDocument::create(['engineering_office_id' => $office->id, 'project_id' => $data['project']->id, 'uploaded_by' => $office->user_id, 'category' => 'technical', 'disk' => 'local', 'path' => 'office-documents/design.pdf', 'original_name' => 'design.pdf', 'mime_type' => 'application/pdf', 'size' => 12]);
        OfficeCalendarEvent::create(['engineering_office_id' => $office->id, 'project_id' => $data['project']->id, 'created_by' => $office->user_id, 'title' => 'Site inspection', 'type' => 'inspection', 'starts_at' => now()->addDay()]);

        $response = $this->actingAs($office->user)->getJson("/api/office/projects/{$data['project']->id}");
        $response->assertOk()
            ->assertJsonPath('project.title', 'Office Tower Design')
            ->assertJsonPath('project.progress', 35)
            ->assertJsonPath('project.client.name', $data['client']->user->name)
            ->assertJsonPath('project.project_request.id', $data['request']->id)
            ->assertJsonPath('project.accepted_quotation.id', $data['contract']->quotation_id)
            ->assertJsonPath('project.contract.id', $data['contract']->id)
            ->assertJsonPath('project.contract.financial.recorded_payments', '600000.00')
            ->assertJsonPath('project.contract.financial.outstanding_amount', '900000.00')
            ->assertJsonPath('project.assignments.0.name', 'Nora Engineer')
            ->assertJsonPath('project.assignments.0.assignment_role', 'Lead Structural Engineer')
            ->assertJsonPath('project.documents.count', 1)
            ->assertJsonPath('project.documents.latest.0.name', 'design.pdf')
            ->assertJsonPath('project.calendar.count', 1)
            ->assertJsonPath('project.calendar.upcoming.0.title', 'Site inspection')
            ->assertJsonPath('project.work_summary.tasks_total', 2)
            ->assertJsonPath('project.work_summary.tasks_completed', 1)
            ->assertJsonPath('project.work_summary.milestones_completed', 1)
            ->assertJsonMissingPath('project.client.role')
            ->assertJsonMissingPath('project.client.password');
    }

    public function test_completed_assignment_history_is_visible_and_cross_office_and_non_office_callers_are_blocked(): void
    {
        $office = EngineeringOffice::factory()->create();
        $mine = $this->officeProject($office, ['status' => ProjectStatus::Completed]);
        $engineerUser = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = Engineer::create(['user_id' => $engineerUser->id, 'engineering_office_id' => $office->id, 'full_name' => $engineerUser->name, 'status' => 'active']);
        $mine['project']->engineers()->attach($engineer->id, ['assignment_role' => 'Former Lead']);
        $other = $this->officeProject(EngineeringOffice::factory()->create());

        $this->actingAs($office->user)->getJson("/api/office/projects/{$mine['project']->id}")
            ->assertOk()->assertJsonPath('project.assignments.0.assignment_role', 'Former Lead');
        $this->actingAs($office->user)->getJson("/api/office/projects/{$other['project']->id}")->assertNotFound();
        $this->actingAs($mine['client']->user)->getJson("/api/office/projects/{$mine['project']->id}")->assertForbidden();
        $this->actingAs($engineerUser)->getJson("/api/office/projects/{$mine['project']->id}")->assertForbidden();
        $this->getJson("/api/office/projects/{$mine['project']->id}")->assertForbidden();
    }
}
