<?php

namespace Tests\Feature;

use App\Models\EngineeringOffice;
use App\Models\Notification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeNotificationsAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_office_admin_notifications_are_user_scoped_and_safe(): void
    {
        $office = EngineeringOffice::factory()->create();
        $otherOffice = EngineeringOffice::factory()->create();
        $own = Notification::factory()->create([
            'user_id' => $office->user_id,
            'title' => 'Office update',
            'data' => ['internal_path' => 'private/office'],
            'read_at' => null,
        ]);
        $other = Notification::factory()->create(['user_id' => $otherOffice->user_id]);

        $this->actingAs($office->user)->getJson('/api/office/notifications')
            ->assertOk()
            ->assertJsonPath('notifications.data.0.id', $own->id)
            ->assertJsonPath('notifications.data.0.title', 'Office update')
            ->assertJsonMissingPath('notifications.data.0.data')
            ->assertJsonMissingPath('notifications.data.0.user_id');

        $this->actingAs($office->user)->putJson("/api/office/notifications/{$own->id}/read")
            ->assertOk()
            ->assertJsonPath('notification.id', $own->id);
        $this->assertNotNull($own->fresh()->read_at);

        $this->actingAs($office->user)->putJson("/api/office/notifications/{$other->id}/read")->assertNotFound();
        $this->actingAs($otherOffice->user)->getJson('/api/office/notifications')
            ->assertOk()->assertJsonPath('notifications.data.0.id', $other->id);
    }
}
