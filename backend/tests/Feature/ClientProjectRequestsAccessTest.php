<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Client;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientProjectRequestsAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_client_only_receives_its_own_requests_and_proposal_counts(): void
    {
        $client = Client::factory()->create();
        $otherClient = Client::factory()->create();
        $own = ProjectRequest::factory()->create(['client_id' => $client->id]);
        Quotation::factory()->create(['project_request_id' => $own->id]);
        $other = ProjectRequest::factory()->create(['client_id' => $otherClient->id]);

        $this->actingAs($client->user)
            ->getJson('/api/client/project-requests')
            ->assertOk()
            ->assertJsonPath('requests.data.0.id', $own->id)
            ->assertJsonPath('requests.data.0.proposal_count', 1)
            ->assertJsonPath('requests.data.0.status', 'receiving_proposals')
            ->assertJsonMissing(['id' => $other->id]);

        $this->actingAs($client->user)->getJson("/api/client/project-requests/{$own->id}")
            ->assertOk()
            ->assertJsonPath('request.id', $own->id)
            ->assertJsonPath('request.proposal_summary.total', 1)
            ->assertJsonMissingPath('request.client_id')
            ->assertJsonMissingPath('request.category_id')
            ->assertJsonMissingPath('request.quotations');
        $this->actingAs($client->user)->getJson("/api/client/project-requests/{$other->id}")->assertNotFound();
    }

    public function test_a_client_can_load_services_and_create_a_request_for_its_own_profile(): void
    {
        $client = Client::factory()->create();
        $category = Category::factory()->create();

        $this->actingAs($client->user)
            ->getJson('/api/client/categories')
            ->assertOk()
            ->assertJsonFragment(['id' => $category->id, 'name' => $category->name]);

        $this->actingAs($client->user)
            ->postJson('/api/client/project-requests', [
                'title' => 'Client-owned request',
                'description' => 'A complete request description.',
                'category_id' => $category->id,
            ])
            ->assertCreated()
            ->assertJsonPath('request.client_id', $client->id)
            ->assertJsonPath('request.category_id', $category->id);
    }
}
