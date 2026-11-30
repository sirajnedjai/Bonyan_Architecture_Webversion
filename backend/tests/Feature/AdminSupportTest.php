<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Client;
use App\Models\SupportTicket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminSupportTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_and_admin_complete_support_workflow(): void
    {
        $client = Client::factory()->create();
        $other = Client::factory()->create();
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $ticketId = $this->actingAs($client->user)->postJson('/api/client/support', ['subject' => 'Need assistance', 'body' => 'Please help with my project.', 'priority' => 'normal'])->assertCreated()->assertJsonPath('ticket.status', 'open')->json('ticket.id');
        $this->actingAs($admin)->getJson('/api/admin/support')->assertOk()->assertJsonFragment(['id' => $ticketId, 'subject' => 'Need assistance'])->assertJsonMissingPath('tickets.data.0.client.email');
        $this->actingAs($admin)->getJson('/api/admin/support/'.$ticketId)->assertOk()->assertJsonPath('ticket.body', 'Please help with my project.')->assertJsonMissingPath('ticket.client_id');
        $this->actingAs($admin)->postJson('/api/admin/support/'.$ticketId.'/replies', ['body' => '  We are reviewing this.  '])->assertCreated()->assertJsonPath('ticket.replies.0.body', 'We are reviewing this.');
        $this->actingAs($client->user)->getJson('/api/client/support/'.$ticketId)->assertOk()->assertJsonPath('ticket.replies.0.sender.type', 'support')->assertJsonPath('ticket.replies.0.body', 'We are reviewing this.');
        $this->actingAs($other->user)->getJson('/api/client/support/'.$ticketId)->assertNotFound();
        $this->actingAs($admin)->patchJson('/api/admin/support/'.$ticketId.'/status', ['status' => 'closed'])->assertOk()->assertJsonPath('ticket.status', 'closed');
        $this->actingAs($client->user)->postJson('/api/client/support/'.$ticketId.'/replies', ['body' => 'Too late'])->assertUnprocessable();
        $this->actingAs($admin)->postJson('/api/admin/support/'.$ticketId.'/replies', ['body' => 'Too late'])->assertUnprocessable();
    }

    public function test_admin_support_enforces_roles_validation_and_missing_records(): void
    {
        $client = Client::factory()->create();
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $ticket = SupportTicket::create(['client_id' => $client->id, 'subject' => 'A ticket', 'body' => 'Details', 'priority' => 'normal']);
        foreach (['/api/admin/support', '/api/admin/support/'.$ticket->id] as $path) $this->actingAs($client->user)->getJson($path)->assertForbidden();
        $this->actingAs($client->user)->postJson('/api/admin/support/'.$ticket->id.'/replies', ['body' => 'Not allowed'])->assertForbidden();
        $this->actingAs($client->user)->patchJson('/api/admin/support/'.$ticket->id.'/status', ['status' => 'closed'])->assertForbidden();
        foreach ([UserRole::Office, UserRole::Engineer] as $role) {
            $this->actingAs(User::factory()->create(['role' => $role]))->getJson('/api/admin/support')->assertForbidden();
            $this->postJson('/api/admin/support/'.$ticket->id.'/replies', ['body' => 'Not allowed'])->assertForbidden();
            $this->patchJson('/api/admin/support/'.$ticket->id.'/status', ['status' => 'closed'])->assertForbidden();
        }
        $this->actingAs($admin)->postJson('/api/admin/support/'.$ticket->id.'/replies', ['body' => '  '])->assertUnprocessable();
        $this->actingAs($admin)->patchJson('/api/admin/support/'.$ticket->id.'/status', ['status' => 'invalid'])->assertUnprocessable();
        $this->actingAs($admin)->getJson('/api/admin/support/99999999')->assertNotFound();
        $this->actingAs($admin)->patchJson('/api/admin/support/'.$ticket->id.'/status', ['status' => 'in_progress'])->assertOk()->assertJsonPath('ticket.status', 'in_progress');
    }

    public function test_guests_cannot_access_admin_support(): void
    {
        $this->getJson('/api/admin/support')->assertUnauthorized();
        $this->postJson('/api/admin/support/1/replies', ['body' => 'Not allowed'])->assertUnauthorized();
        $this->patchJson('/api/admin/support/1/status', ['status' => 'closed'])->assertUnauthorized();
    }
}
