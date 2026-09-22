<?php

namespace Tests\Feature;

use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Contract;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentCalendarEvent;
use App\Models\IndependentEngineer;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class IndependentEngineerCalendarTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0: User, 1: IndependentEngineer} */
    private function engineer(): array
    {
        $user = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = IndependentEngineer::factory()->create(['user_id' => $user->id, 'status' => 'active', 'is_verified' => false]);

        return [$user, $engineer];
    }

    private function project(IndependentEngineer $engineer, ProjectStatus $status = ProjectStatus::Active): Project
    {
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $quotation = Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => IndependentEngineer::class,
            'proposer_id' => $engineer->id,
            'status' => QuotationStatus::Accepted,
        ]);
        $project = Project::factory()->create(['project_request_id' => $request->id, 'client_id' => $client->id, 'category_id' => $request->category_id, 'status' => $status]);
        Contract::factory()->create(['project_id' => $project->id, 'quotation_id' => $quotation->id]);

        return $project;
    }

    private function event(IndependentEngineer $engineer, array $attributes = []): IndependentCalendarEvent
    {
        return IndependentCalendarEvent::query()->create([
            'independent_engineer_id' => $engineer->id,
            'title' => 'Calendar event',
            'type' => 'meeting',
            'starts_at' => '2026-09-15 09:00:00',
            ...$attributes,
        ]);
    }

    public function test_safe_list_uses_timezone_default_filters_ranges_and_deterministic_ordering(): void
    {
        [$user, $engineer] = $this->engineer();
        $project = $this->project($engineer);
        $inside = $this->event($engineer, ['project_id' => $project->id, 'title' => 'Inspection', 'type' => 'inspection', 'starts_at' => '2026-09-15 09:00:00']);
        $sameStart = $this->event($engineer, ['title' => 'Review', 'type' => 'review', 'starts_at' => '2026-09-15 09:00:00']);
        $before = $this->event($engineer, ['title' => 'Spans from before', 'starts_at' => '2026-09-01 09:00:00', 'ends_at' => '2026-09-16 09:00:00']);
        $after = $this->event($engineer, ['title' => 'Spans after', 'starts_at' => '2026-09-16 09:00:00', 'ends_at' => '2026-09-30 09:00:00']);
        $spanning = $this->event($engineer, ['title' => 'Spans all', 'starts_at' => '2026-09-01 09:00:00', 'ends_at' => '2026-09-30 09:00:00']);
        $outside = $this->event($engineer, ['title' => 'Outside', 'starts_at' => '2026-10-01 09:00:00']);

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/calendar?from=2026-09-15T00:00:00Z&to=2026-09-20T23:59:59Z')
            ->assertOk()
            ->assertJsonPath('timezone', 'UTC')
            ->assertJsonPath('events.per_page', 100)
            ->assertJsonPath('events.data.0.id', $before->id)
            ->assertJsonPath('events.data.1.id', $spanning->id)
            ->assertJsonPath('events.data.2.id', $inside->id)
            ->assertJsonPath('events.data.3.id', $sameStart->id)
            ->assertJsonPath('events.data.4.id', $after->id)
            ->assertJsonPath('events.data.2.project.id', $project->id)
            ->assertJsonMissing(['id' => $outside->id]);
        $response->assertJsonMissingPath('events.data.0.independent_engineer_id')
            ->assertJsonMissingPath('events.data.0.project_id')
            ->assertJsonMissingPath('events.data.0.project.client');
        $this->actingAs($user)->getJson('/api/engineer/independent/calendar?project_id='.$project->id.'&type=inspection&from=2026-09-15T00:00:00Z&to=2026-09-20T23:59:59Z')
            ->assertOk()->assertJsonPath('events.total', 1)->assertJsonPath('events.data.0.id', $inside->id);
        [, $otherEngineer] = $this->engineer();
        $foreignProject = $this->project($otherEngineer);
        $this->actingAs($user)->getJson('/api/engineer/independent/calendar?project_id='.$foreignProject->id)->assertNotFound();
        $this->actingAs($user)->getJson('/api/engineer/independent/calendar?type=unknown')->assertUnprocessable()->assertJsonValidationErrors('type');
        $this->actingAs($user)->getJson('/api/engineer/independent/calendar?from=2026-09-20T00:00:00Z&to=2026-09-19T00:00:00Z')->assertUnprocessable()->assertJsonValidationErrors('to');
        $this->actingAs($user)->getJson('/api/engineer/independent/calendar?from=2026-09-15T00:00:00')->assertUnprocessable()->assertJsonValidationErrors('from');
    }

    public function test_create_normalizes_utc_accepts_terminal_projects_and_rejects_invalid_input(): void
    {
        [$user, $engineer] = $this->engineer();
        $completed = $this->project($engineer, ProjectStatus::Completed);
        $cancelled = $this->project($engineer, ProjectStatus::Cancelled);
        $created = $this->actingAs($user)->postJson('/api/engineer/independent/calendar', [
            'title' => '  Completed inspection  ', 'type' => 'inspection', 'project_id' => $completed->id,
            'starts_at' => '2026-09-15T10:00:00+01:00', 'ends_at' => '2026-09-15T11:00:00+01:00',
        ])->assertCreated()->assertJsonPath('event.title', 'Completed inspection')->assertJsonPath('event.starts_at', '2026-09-15T09:00:00+00:00')->assertJsonPath('event.project.id', $completed->id);
        $this->assertDatabaseHas('independent_calendar_events', ['id' => $created->json('event.id'), 'starts_at' => '2026-09-15 09:00:00']);
        $this->actingAs($user)->postJson('/api/engineer/independent/calendar', ['title' => 'Cancelled review', 'type' => 'review', 'project_id' => $cancelled->id, 'starts_at' => '2026-09-16T09:00:00Z'])->assertCreated();
        $this->actingAs($user)->postJson('/api/engineer/independent/calendar', ['title' => 'Point event', 'type' => 'meeting', 'starts_at' => '2026-09-16T09:00:00Z', 'ends_at' => '2026-09-16T09:00:00Z'])->assertCreated();
        foreach ([
            ['title' => '   ', 'type' => 'meeting', 'starts_at' => '2026-09-16T09:00:00Z'],
            ['title' => 'Bad type', 'type' => 'unknown', 'starts_at' => '2026-09-16T09:00:00Z'],
            ['title' => 'Ambiguous time', 'type' => 'meeting', 'starts_at' => '2026-09-16T09:00:00'],
            ['title' => 'Bad interval', 'type' => 'meeting', 'starts_at' => '2026-09-16T10:00:00Z', 'ends_at' => '2026-09-16T09:00:00Z'],
        ] as $payload) {
            $this->actingAs($user)->postJson('/api/engineer/independent/calendar', $payload)->assertUnprocessable();
        }
        [, $otherEngineer] = $this->engineer();
        $foreign = $this->project($otherEngineer);
        $this->actingAs($user)->postJson('/api/engineer/independent/calendar', ['title' => 'Foreign', 'type' => 'meeting', 'project_id' => $foreign->id, 'starts_at' => '2026-09-16T09:00:00Z'])->assertNotFound();
    }

    public function test_update_validates_effective_interval_and_allows_owned_project_change_or_unlink(): void
    {
        [$user, $engineer] = $this->engineer();
        $first = $this->project($engineer);
        $second = $this->project($engineer);
        $event = $this->event($engineer, ['project_id' => $first->id, 'starts_at' => '2026-09-15 09:00:00', 'ends_at' => '2026-09-15 10:00:00']);
        $this->actingAs($user)->putJson('/api/engineer/independent/calendar/'.$event->id, ['title' => 'Updated', 'type' => 'review', 'project_id' => $second->id, 'starts_at' => '2026-09-15T11:00:00+02:00'])
            ->assertOk()->assertJsonPath('event.title', 'Updated')->assertJsonPath('event.type', 'review')->assertJsonPath('event.project.id', $second->id)->assertJsonPath('event.starts_at', '2026-09-15T09:00:00+00:00');
        $this->actingAs($user)->putJson('/api/engineer/independent/calendar/'.$event->id, ['project_id' => null])->assertOk()->assertJsonPath('event.project', null);
        $this->actingAs($user)->putJson('/api/engineer/independent/calendar/'.$event->id, ['starts_at' => '2026-09-15T12:00:00Z'])->assertUnprocessable()->assertJsonValidationErrors('ends_at');
        $this->actingAs($user)->putJson('/api/engineer/independent/calendar/'.$event->id, ['ends_at' => '2026-09-15T08:00:00Z'])->assertUnprocessable()->assertJsonValidationErrors('ends_at');
        $this->actingAs($user)->putJson('/api/engineer/independent/calendar/'.$event->id, ['type' => 'unknown'])->assertUnprocessable()->assertJsonValidationErrors('type');
        [, $otherEngineer] = $this->engineer();
        $foreign = $this->project($otherEngineer);
        $this->actingAs($user)->putJson('/api/engineer/independent/calendar/'.$event->id, ['project_id' => $foreign->id])->assertNotFound();
    }

    public function test_timezone_changes_propagate_without_rewriting_events_and_authorization_is_isolated(): void
    {
        [$user, $engineer] = $this->engineer();
        $event = $this->event($engineer, ['starts_at' => '2026-09-15 09:00:00']);
        $this->actingAs($user)->putJson('/api/engineer/independent/settings', ['timezone' => 'Africa/Algiers'])->assertOk();
        $this->actingAs($user)->getJson('/api/engineer/independent/calendar')->assertOk()->assertJsonPath('timezone', 'Africa/Algiers')->assertJsonPath('events.data.0.starts_at', '2026-09-15T09:00:00+00:00');
        [$otherUser, $otherEngineer] = $this->engineer();
        $this->actingAs($otherUser)->putJson('/api/engineer/independent/calendar/'.$event->id, ['title' => 'No'])->assertNotFound();
        $this->actingAs($otherUser)->deleteJson('/api/engineer/independent/calendar/'.$event->id)->assertNotFound();
        $this->actingAs($user)->deleteJson('/api/engineer/independent/calendar/'.$event->id)->assertOk();
        $this->assertDatabaseMissing('independent_calendar_events', ['id' => $event->id]);

        $officeEngineer = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::query()->create(['user_id' => $officeEngineer->id, 'engineering_office_id' => EngineeringOffice::factory()->create()->id, 'full_name' => 'Office engineer', 'status' => 'active']);
        $unresolved = User::factory()->create(['role' => UserRole::Engineer]);
        foreach ([$officeEngineer, $unresolved, User::factory()->create(['role' => UserRole::Client]), User::factory()->create(['role' => UserRole::Office]), User::factory()->create(['role' => UserRole::Admin])] as $actor) {
            $this->actingAs($actor)->getJson('/api/engineer/independent/calendar')->assertForbidden();
        }
        $this->app['auth']->guard()->logout();
        $this->getJson('/api/engineer/independent/calendar')->assertUnauthorized();
    }
}
