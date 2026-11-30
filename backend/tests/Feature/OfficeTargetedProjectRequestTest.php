<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Client;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class OfficeTargetedProjectRequestTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalog_and_targeted_request_are_scoped_and_idempotent(): void
    {
        $client = Client::factory()->create();
        $office = EngineeringOffice::factory()->create(['is_verified' => true]);
        $other = EngineeringOffice::factory()->create(['is_verified' => true]);
        $engineer = User::factory()->create(['role' => UserRole::Engineer]);
        IndependentEngineer::factory()->create(['user_id' => $engineer->id, 'status' => 'active', 'is_verified' => true]);
        $services = $this->actingAs($client->user)->getJson('/api/client/categories')->assertOk()->json('categories');
        $names = array_column($services, 'name');
        $this->assertContains('House Design', $names);
        $this->assertContains('Construction Project', $names);
        foreach (['house-design', 'construction-project'] as $slug) {
            $category = Category::where('slug', $slug)->firstOrFail();
            $data = ['title' => 'Private request '.$slug, 'description' => 'Design and project details', 'category_id' => $category->id, 'target_office_id' => $office->id, 'submission_key' => (string) Str::uuid(), 'budget' => null, 'target_execution_date' => null];
            $created = $this->actingAs($client->user)->postJson('/api/client/project-requests', $data)->assertCreated();
            $id = $created->json('request.id');
            $this->actingAs($client->user)->postJson('/api/client/project-requests', $data)->assertCreated()->assertJsonPath('request.id', $id);
            $this->assertDatabaseHas('project_requests', ['id' => $id, 'client_id' => $client->id, 'category_id' => $category->id, 'target_office_id' => $office->id]);
            $this->assertDatabaseMissing('projects', ['project_request_id' => $id]);
            $this->assertSame(1, Notification::where('user_id', $office->user_id)->where('title', 'New Project Request')->where('data->project_request_id', $id)->count());
            $this->actingAs($office->user)->getJson('/api/office/requests/'.$id)->assertOk()->assertJsonPath('request.category.name', $category->name);
            $this->actingAs($office->user)->getJson('/api/office/notifications')->assertOk()->assertJsonFragment(['project_request_id' => $id]);
            $this->actingAs($other->user)->getJson('/api/office/requests/'.$id)->assertNotFound();
            $this->actingAs($other->user)->putJson('/api/office/requests/'.$id.'/proposal', ['amount' => 10, 'timeline_days' => 3])->assertNotFound();
            $this->actingAs($engineer)->getJson('/api/engineer/independent/requests/'.$id)->assertNotFound();
            $this->actingAs($engineer)->postJson('/api/engineer/independent/proposals', ['project_request_id' => $id, 'amount' => 10, 'timeline_days' => 3, 'valid_until' => now()->addDay()->toDateString()])->assertNotFound();
        }
    }

    public function test_invalid_or_unverified_office_and_invalid_service_are_rejected(): void
    {
        $client = Client::factory()->create();
        $unverified = EngineeringOffice::factory()->create(['is_verified' => false]);
        $data = ['title' => 'Test', 'description' => 'Details', 'category_id' => Category::where('slug', 'house-design')->value('id'), 'target_office_id' => $unverified->id];
        $this->actingAs($client->user)->postJson('/api/client/project-requests', $data)->assertUnprocessable()->assertJsonValidationErrors('target_office_id');
        $this->actingAs($client->user)->postJson('/api/client/project-requests', [...$data, 'target_office_id' => 999999])->assertUnprocessable()->assertJsonValidationErrors('target_office_id');
        $this->actingAs($client->user)->postJson('/api/client/project-requests', [...$data, 'category_id' => 999999])->assertUnprocessable()->assertJsonValidationErrors('category_id');
    }
}
