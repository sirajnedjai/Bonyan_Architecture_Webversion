<?php

namespace Tests\Feature;

use App\Enums\ProjectStatus;
use App\Models\Attachment;
use App\Models\Client;
use App\Models\Project;
use App\Models\ProjectRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientProjectsAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_client_only_receives_and_opens_its_own_projects(): void
    {
        $client = Client::factory()->create();
        $otherClient = Client::factory()->create();
        $own = Project::factory()->create([
            'client_id' => $client->id,
            'project_request_id' => ProjectRequest::factory()->create(['client_id' => $client->id])->id,
            'status' => ProjectStatus::Active,
            'progress' => 135,
        ]);
        $other = Project::factory()->create([
            'client_id' => $otherClient->id,
            'project_request_id' => ProjectRequest::factory()->create(['client_id' => $otherClient->id])->id,
        ]);

        $this->actingAs($client->user)
            ->getJson('/api/client/projects')
            ->assertOk()
            ->assertJsonPath('projects.data.0.id', $own->id)
            ->assertJsonPath('projects.data.0.progress', 100)
            ->assertJsonMissing(['id' => $other->id]);

        Attachment::factory()->create([
            'attachable_type' => 'project',
            'attachable_id' => $own->id,
            'project_id' => $own->id,
            'path' => 'private/client-a/drawing.pdf',
            'disk' => 'local',
            'original_name' => 'drawing.pdf',
        ]);

        $this->actingAs($client->user)->getJson("/api/client/projects/{$own->id}")
            ->assertOk()
            ->assertJsonPath('project.id', $own->id)
            ->assertJsonPath('project.documents.0.name', 'drawing.pdf')
            ->assertJsonMissingPath('project.documents.0.path')
            ->assertJsonMissingPath('project.documents.0.disk')
            ->assertJsonMissingPath('project.client_id');
        $this->actingAs($client->user)->getJson("/api/client/projects/{$other->id}")->assertNotFound();
    }

    public function test_a_client_can_update_only_its_own_draft_project(): void
    {
        $client = Client::factory()->create();
        $otherClient = Client::factory()->create();
        $own = Project::factory()->create(['client_id' => $client->id, 'status' => ProjectStatus::Draft]);
        $other = Project::factory()->create(['client_id' => $otherClient->id, 'status' => ProjectStatus::Draft]);

        $this->actingAs($client->user)->putJson("/api/client/projects/{$own->id}", ['title' => 'Updated draft'])
            ->assertOk()
            ->assertJsonPath('project.title', 'Updated draft');
        $this->actingAs($client->user)->putJson("/api/client/projects/{$other->id}", ['title' => 'Unauthorized update'])->assertNotFound();
    }
}
