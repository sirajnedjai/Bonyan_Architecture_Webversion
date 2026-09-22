<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\EngineeringOffice;
use App\Models\Notification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientNotificationsAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_notifications_are_user_scoped_and_expose_only_safe_list_fields(): void
    {
        $clientA = Client::factory()->create();
        $clientB = Client::factory()->create();
        $office = EngineeringOffice::factory()->create();
        $own = Notification::factory()->create(['user_id' => $clientA->user_id, 'title' => 'Project awarded', 'data' => ['project_id' => 99, 'internal_path' => 'private/project/99']]);
        $other = Notification::factory()->create(['user_id' => $clientB->user_id]);

        $this->actingAs($clientA->user)->getJson('/api/client/notifications')
            ->assertOk()
            ->assertJsonPath('notifications.data.0.id', $own->id)
            ->assertJsonPath('notifications.data.0.title', 'Project awarded')
            ->assertJsonMissingPath('notifications.data.0.data')
            ->assertJsonMissing(['id' => $other->id]);
        $this->actingAs($clientA->user)->putJson("/api/client/notifications/{$own->id}/read")
            ->assertOk()
            ->assertJsonPath('notification.id', $own->id)
            ->assertJsonMissingPath('notification.data');
        $this->assertNotNull($own->fresh()->read_at);

        $this->actingAs($clientB->user)->putJson("/api/client/notifications/{$own->id}/read")->assertNotFound();
        $this->actingAs($office->user)->getJson('/api/client/notifications')->assertForbidden();
    }
}
