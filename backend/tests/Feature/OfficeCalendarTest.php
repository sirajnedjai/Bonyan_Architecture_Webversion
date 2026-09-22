<?php

namespace Tests\Feature;

use App\Enums\ContractStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Contract;
use App\Models\EngineeringOffice;
use App\Models\OfficeCalendarEvent;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeCalendarTest extends TestCase
{
    use RefreshDatabase;

    private function projectFor(EngineeringOffice $office, array $attributes = []): Project
    {
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $project = Project::factory()->create([
            'project_request_id' => $request->id,
            'client_id' => $client->id,
            'category_id' => $request->category_id,
            'status' => ProjectStatus::Active,
            ...$attributes,
        ]);
        $quotation = Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => EngineeringOffice::class,
            'proposer_id' => $office->id,
            'status' => QuotationStatus::Accepted,
        ]);
        Contract::factory()->create([
            'project_id' => $project->id,
            'quotation_id' => $quotation->id,
            'status' => ContractStatus::Active,
        ]);

        return $project;
    }

    private function event(EngineeringOffice $office, array $attributes = []): OfficeCalendarEvent
    {
        return OfficeCalendarEvent::create([
            'engineering_office_id' => $office->id,
            'created_by' => $office->user_id,
            'title' => 'Office event',
            'type' => 'meeting',
            'starts_at' => Carbon::parse('2026-09-15T10:00:00+00:00'),
            ...$attributes,
        ]);
    }

    public function test_list_is_resource_backed_office_scoped_and_returns_timezone_metadata(): void
    {
        $office = EngineeringOffice::factory()->create();
        $office->setting()->create(['timezone' => 'Africa/Algiers']);
        $project = $this->projectFor($office, ['title' => 'Office Tower Design']);
        $event = $this->event($office, ['project_id' => $project->id, 'description' => 'Review the latest drawings.']);
        $other = $this->event(EngineeringOffice::factory()->create(), ['title' => 'Other office event']);

        $this->actingAs($office->user)->getJson('/api/office/calendar')
            ->assertOk()
            ->assertJsonPath('timezone', 'Africa/Algiers')
            ->assertJsonPath('events.data.0.id', $event->id)
            ->assertJsonPath('events.data.0.project.id', $project->id)
            ->assertJsonPath('events.data.0.project.title', 'Office Tower Design')
            ->assertJsonPath('events.data.0.description', 'Review the latest drawings.')
            ->assertJsonMissing(['id' => $other->id])
            ->assertJsonMissingPath('events.data.0.engineering_office_id')
            ->assertJsonMissingPath('events.data.0.project_id')
            ->assertJsonMissingPath('events.data.0.created_by')
            ->assertJsonStructure(['events' => ['data', 'current_page', 'last_page', 'per_page', 'total']]);
    }

    public function test_calendar_uses_utc_timezone_metadata_when_office_settings_are_unset(): void
    {
        $office = EngineeringOffice::factory()->create();

        $this->actingAs($office->user)->getJson('/api/office/calendar')
            ->assertOk()
            ->assertJsonPath('timezone', 'UTC');
    }

    public function test_office_can_create_office_and_project_events_with_unambiguous_utc_timestamps(): void
    {
        $office = EngineeringOffice::factory()->create();
        $project = $this->projectFor($office);
        $payload = [
            'title' => '  Site inspection  ',
            'description' => 'Inspect the completed foundations.',
            'type' => 'inspection',
            'starts_at' => '2026-09-10T10:00:00+01:00',
            'ends_at' => '2026-09-10T11:00:00+01:00',
            'project_id' => $project->id,
        ];

        $response = $this->actingAs($office->user)->postJson('/api/office/calendar', $payload)
            ->assertCreated()
            ->assertJsonPath('event.title', 'Site inspection')
            ->assertJsonPath('event.project.id', $project->id)
            ->assertJsonPath('event.starts_at', '2026-09-10T09:00:00+00:00')
            ->assertJsonPath('event.ends_at', '2026-09-10T10:00:00+00:00');
        $this->assertDatabaseHas('office_calendar_events', [
            'id' => $response->json('event.id'),
            'engineering_office_id' => $office->id,
            'project_id' => $project->id,
            'title' => 'Site inspection',
            'starts_at' => '2026-09-10 09:00:00',
        ]);

        $this->actingAs($office->user)->postJson('/api/office/calendar', [
            'title' => 'Office planning', 'type' => 'meeting', 'starts_at' => '2026-09-11T09:00:00Z',
        ])->assertCreated()->assertJsonPath('event.project', null);

        $completedProject = $this->projectFor($office, ['status' => ProjectStatus::Completed]);
        $this->actingAs($office->user)->postJson('/api/office/calendar', [
            'title' => 'Post-project review', 'type' => 'review', 'starts_at' => '2026-09-12T09:00:00Z', 'project_id' => $completedProject->id,
        ])->assertCreated()->assertJsonPath('event.project.id', $completedProject->id);
    }

    public function test_create_rejects_invalid_calendar_payloads_and_cross_office_projects(): void
    {
        $office = EngineeringOffice::factory()->create();
        $otherProject = $this->projectFor(EngineeringOffice::factory()->create());
        $base = ['title' => 'Review', 'type' => 'review', 'starts_at' => '2026-09-10T10:00:00+00:00'];

        $this->actingAs($office->user)->postJson('/api/office/calendar', [...$base, 'title' => '   '])->assertUnprocessable()->assertJsonValidationErrors('title');
        $this->actingAs($office->user)->postJson('/api/office/calendar', [...$base, 'type' => 'invented'])->assertUnprocessable()->assertJsonValidationErrors('type');
        $this->actingAs($office->user)->postJson('/api/office/calendar', [...$base, 'starts_at' => '2026-09-10T10:00:00'])->assertUnprocessable()->assertJsonValidationErrors('starts_at');
        $this->actingAs($office->user)->postJson('/api/office/calendar', [...$base, 'ends_at' => '2026-09-10T09:00:00+00:00'])->assertUnprocessable()->assertJsonValidationErrors('ends_at');
        $this->actingAs($office->user)->postJson('/api/office/calendar', [...$base, 'ends_at' => $base['starts_at']])->assertCreated();
        $this->actingAs($office->user)->postJson('/api/office/calendar', [...$base, 'project_id' => $otherProject->id])->assertUnprocessable();
    }

    public function test_update_preserves_interval_integrity_and_can_change_project_and_description(): void
    {
        $office = EngineeringOffice::factory()->create();
        $first = $this->projectFor($office);
        $second = $this->projectFor($office);
        $event = $this->event($office, [
            'project_id' => $first->id,
            'starts_at' => Carbon::parse('2026-09-10T10:00:00+00:00'),
            'ends_at' => Carbon::parse('2026-09-10T12:00:00+00:00'),
        ]);

        $this->actingAs($office->user)->putJson("/api/office/calendar/{$event->id}", ['starts_at' => '2026-09-10T13:00:00+00:00'])
            ->assertUnprocessable()->assertJsonValidationErrors('ends_at');
        $this->actingAs($office->user)->putJson("/api/office/calendar/{$event->id}", ['ends_at' => '2026-09-10T09:00:00+00:00'])
            ->assertUnprocessable()->assertJsonValidationErrors('ends_at');
        $this->actingAs($office->user)->putJson("/api/office/calendar/{$event->id}", [
            'title' => 'Updated review',
            'type' => 'review',
            'description' => 'Updated planning notes.',
            'project_id' => $second->id,
            'ends_at' => '2026-09-10T13:00:00+00:00',
        ])->assertOk()
            ->assertJsonPath('event.title', 'Updated review')
            ->assertJsonPath('event.type', 'review')
            ->assertJsonPath('event.project.id', $second->id);
        $this->actingAs($office->user)->putJson("/api/office/calendar/{$event->id}", ['project_id' => null])
            ->assertOk()->assertJsonPath('event.project', null);
    }

    public function test_range_uses_correct_point_and_ranged_event_overlap_semantics(): void
    {
        $office = EngineeringOffice::factory()->create();
        $this->event($office, ['title' => 'Point inside', 'starts_at' => Carbon::parse('2026-09-15T10:00:00+00:00')]);
        $this->event($office, ['title' => 'Point outside', 'starts_at' => Carbon::parse('2026-09-21T10:00:00+00:00')]);
        $this->event($office, ['title' => 'Ends inside', 'starts_at' => Carbon::parse('2026-09-01T10:00:00+00:00'), 'ends_at' => Carbon::parse('2026-09-12T10:00:00+00:00')]);
        $this->event($office, ['title' => 'Starts inside', 'starts_at' => Carbon::parse('2026-09-18T10:00:00+00:00'), 'ends_at' => Carbon::parse('2026-09-25T10:00:00+00:00')]);
        $this->event($office, ['title' => 'Spans range', 'starts_at' => Carbon::parse('2026-09-01T10:00:00+00:00'), 'ends_at' => Carbon::parse('2026-09-25T10:00:00+00:00')]);
        $this->event($office, ['title' => 'Range outside', 'starts_at' => Carbon::parse('2026-08-01T10:00:00+00:00'), 'ends_at' => Carbon::parse('2026-08-02T10:00:00+00:00')]);

        $response = $this->actingAs($office->user)->getJson('/api/office/calendar?from=2026-09-10T00:00:00Z&to=2026-09-20T23:59:59Z');
        $response->assertOk()
            ->assertJsonFragment(['title' => 'Point inside'])
            ->assertJsonFragment(['title' => 'Ends inside'])
            ->assertJsonFragment(['title' => 'Starts inside'])
            ->assertJsonFragment(['title' => 'Spans range'])
            ->assertJsonMissing(['title' => 'Point outside'])
            ->assertJsonMissing(['title' => 'Range outside']);
        $this->actingAs($office->user)->getJson('/api/office/calendar?from=not-a-date')->assertUnprocessable()->assertJsonValidationErrors('from');
        $this->actingAs($office->user)->getJson('/api/office/calendar?to=not-a-date')->assertUnprocessable()->assertJsonValidationErrors('to');
        $this->actingAs($office->user)->getJson('/api/office/calendar?from=2026-09-21T00:00:00Z&to=2026-09-20T00:00:00Z')->assertUnprocessable()->assertJsonValidationErrors('to');
    }

    public function test_project_type_and_range_filters_are_scoped_and_composable(): void
    {
        $office = EngineeringOffice::factory()->create();
        $project = $this->projectFor($office);
        $other = $this->projectFor($office);
        $otherOfficeProject = $this->projectFor(EngineeringOffice::factory()->create());
        $included = $this->event($office, ['project_id' => $project->id, 'type' => 'inspection', 'title' => 'Included inspection']);
        $this->event($office, ['project_id' => $project->id, 'type' => 'meeting', 'title' => 'Wrong type']);
        $this->event($office, ['project_id' => $other->id, 'type' => 'inspection', 'title' => 'Wrong project']);

        $this->actingAs($office->user)->getJson("/api/office/calendar?project_id={$project->id}&type=inspection&from=2026-09-10T00:00:00Z&to=2026-09-20T00:00:00Z")
            ->assertOk()->assertJsonPath('events.data.0.id', $included->id);
        $this->actingAs($office->user)->getJson("/api/office/calendar?project_id={$otherOfficeProject->id}")->assertUnprocessable();
        $this->actingAs($office->user)->getJson('/api/office/calendar?type=not-a-type')->assertUnprocessable()->assertJsonValidationErrors('type');
    }

    public function test_event_mutations_are_office_admin_only_and_cross_office_events_are_hidden(): void
    {
        $office = EngineeringOffice::factory()->create();
        $event = $this->event($office);
        $otherOffice = EngineeringOffice::factory()->create();
        $client = Client::factory()->create();
        $engineer = User::factory()->create(['role' => UserRole::Engineer]);

        $this->actingAs($otherOffice->user)->putJson("/api/office/calendar/{$event->id}", ['title' => 'Nope'])->assertNotFound();
        $this->actingAs($otherOffice->user)->deleteJson("/api/office/calendar/{$event->id}")->assertNotFound();
        $this->actingAs($client->user)->getJson('/api/office/calendar')->assertForbidden();
        $this->actingAs($engineer)->getJson('/api/office/calendar')->assertForbidden();
        $this->getJson('/api/office/calendar')->assertForbidden();
        $this->actingAs($office->user)->deleteJson("/api/office/calendar/{$event->id}")->assertOk();
        $this->assertDatabaseMissing('office_calendar_events', ['id' => $event->id]);
    }
}
