<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class EngineerInvitationNotificationTest extends TestCase
{
    use RefreshDatabase;

    private function send(): array
    {
        Mail::fake();
        $office = EngineeringOffice::factory()->create(['is_verified' => true]);
        $user = User::factory()->create(['role' => UserRole::Engineer, 'is_active' => true]);
        IndependentEngineer::factory()->create(['user_id' => $user->id, 'status' => 'active', 'is_verified' => true]);
        $response = $this->actingAs($office->user)->postJson('/api/office/engineer-invitations', ['name' => $user->name, 'email' => $user->email])->assertCreated();
        return [$office, $user, $response->json('invitation.id')];
    }

    public function test_recipient_can_read_without_responding_and_decline_once(): void
    {
        [$office, $user, $id] = $this->send();
        $response = $this->actingAs($user)->getJson('/api/engineer/independent/notifications')->assertOk()->assertJsonPath('unread_count', 1)->assertJsonPath('notifications.data.0.invitation.status', 'pending')->assertJsonPath('notifications.data.0.invitation.office_verified', true)->assertJsonMissingPath('notifications.data.0.data');
        $notificationId = $response->json('notifications.data.0.id');
        $other = User::factory()->create(['role' => UserRole::Engineer, 'is_active' => true]);
        IndependentEngineer::factory()->create(['user_id' => $other->id]);
        $this->actingAs($other)->getJson('/api/engineer/independent/invitations/'.$id)->assertNotFound();
        $this->actingAs($other)->postJson('/api/engineer/independent/invitations/'.$id.'/decline')->assertNotFound();
        $this->actingAs($user)->putJson('/api/engineer/independent/notifications/'.$notificationId.'/read')->assertOk()->assertJsonPath('notification.invitation.status', 'pending');
        $this->assertDatabaseHas('engineer_invitations', ['id' => $id, 'status' => 'pending']);
        $this->actingAs($user)->getJson('/api/engineer/independent/invitations/'.$id)->assertOk()->assertJsonPath('invitation.requires_policy_acknowledgement', true);
        $this->actingAs($user)->postJson('/api/engineer/independent/invitations/'.$id.'/decline')->assertOk();
        $this->actingAs($user)->postJson('/api/engineer/independent/invitations/'.$id.'/decline')->assertGone();
        $this->actingAs($user)->postJson('/api/engineer/independent/invitations/'.$id.'/accept', ['policy_acknowledged' => true])->assertGone();
        $this->assertDatabaseHas('engineer_invitations', ['id' => $id, 'status' => 'declined']);
        $this->assertDatabaseMissing('engineers', ['user_id' => $user->id, 'engineering_office_id' => $office->id]);
        $this->actingAs($office->user)->getJson('/api/office/notifications')->assertOk()->assertJsonPath('notifications.data.0.type', 'engineer_invitation_declined')->assertJsonPath('notifications.data.0.invitation.status', 'declined');
        $this->assertSame(1, Notification::where('user_id', $office->user_id)->where('type', 'engineer_invitation_declined')->count());
    }

    public function test_invitation_remains_bound_to_original_user_when_email_changes(): void
    {
        [$office, $user, $id] = $this->send();
        $oldEmail = $user->email;
        $user->update(['email' => 'changed@example.test']);
        $other = User::factory()->create(['role' => UserRole::Engineer, 'is_active' => true, 'email' => $oldEmail]);
        IndependentEngineer::factory()->create(['user_id' => $other->id]);
        $this->actingAs($other)->getJson('/api/engineer/independent/invitations/'.$id)->assertNotFound();
        $this->actingAs($other)->postJson('/api/engineer/independent/invitations/'.$id.'/decline')->assertNotFound();
        $this->actingAs($user)->getJson('/api/engineer/independent/invitations/'.$id)->assertOk();
        $this->actingAs($user)->postJson('/api/engineer/independent/invitations/'.$id.'/accept', ['policy_acknowledged' => true])->assertCreated();
        $this->assertDatabaseHas('engineers', ['user_id' => $user->id, 'engineering_office_id' => $office->id]);
    }

    public function test_pending_invitation_remains_visible_after_newer_notifications_and_cancel_is_current(): void
    {
        [$office, $user, $id] = $this->send();
        for ($i = 0; $i < 35; $i++) {
            Notification::create(['user_id' => $user->id, 'type' => \App\Enums\NotificationType::System, 'title' => 'Later update', 'created_at' => now()->addSeconds($i + 1)]);
        }
        $this->actingAs($user)->getJson('/api/engineer/independent/notifications')->assertOk()->assertJsonFragment(['id' => $id, 'status' => 'pending']);
        $this->actingAs($office->user)->patchJson('/api/office/engineer-invitations/'.$id.'/cancel')->assertOk();
        $this->actingAs($user)->getJson('/api/engineer/independent/invitations/'.$id)->assertGone();
        $this->actingAs($user)->postJson('/api/engineer/independent/invitations/'.$id.'/decline')->assertGone();
    }

    public function test_failed_office_response_notification_rolls_back_acceptance(): void
    {
        [$office, $user, $id] = $this->send();
        Notification::creating(function (Notification $notification) {
            if ($notification->type === \App\Enums\NotificationType::EngineerInvitationAccepted) throw new \RuntimeException('Synthetic notification failure');
        });
        try {
            $this->actingAs($user)->postJson('/api/engineer/independent/invitations/'.$id.'/accept', ['policy_acknowledged' => true])->assertServerError();
            $this->assertDatabaseHas('engineer_invitations', ['id' => $id, 'status' => 'pending']);
            $this->assertDatabaseMissing('engineers', ['user_id' => $user->id, 'engineering_office_id' => $office->id]);
            $this->assertSame(0, Notification::where('user_id', $office->user_id)->count());
        } finally {
            Notification::flushEventListeners();
        }
    }

    public function test_acceptance_by_id_requires_acknowledgement_and_notifies_office_once(): void
    {
        [$office, $user, $id] = $this->send();
        $this->actingAs($user)->postJson('/api/engineer/independent/invitations/'.$id.'/accept', [])->assertUnprocessable();
        $this->assertSame(0, Notification::where('user_id', $office->user_id)->count());
        $this->actingAs($user)->postJson('/api/engineer/independent/invitations/'.$id.'/accept', ['policy_acknowledged' => true])->assertCreated();
        $this->actingAs($user)->postJson('/api/engineer/independent/invitations/'.$id.'/accept', ['policy_acknowledged' => true])->assertConflict();
        $this->assertDatabaseHas('engineers', ['user_id' => $user->id, 'engineering_office_id' => $office->id]);
        $this->assertDatabaseHas('independent_engineers', ['user_id' => $user->id, 'is_verified' => true]);
        $this->actingAs($office->user)->getJson('/api/office/notifications')->assertOk()->assertJsonPath('notifications.data.0.type', 'engineer_invitation_accepted')->assertJsonPath('notifications.data.0.invitation.status', 'accepted');
        $this->assertSame(1, Notification::where('user_id', $office->user_id)->where('type', 'engineer_invitation_accepted')->count());
    }
}
