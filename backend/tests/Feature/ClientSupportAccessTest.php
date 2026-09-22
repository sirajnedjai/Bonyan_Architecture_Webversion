<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\SupportTicket;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientSupportAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_can_create_and_only_view_own_tickets(): void
    {
        $client = Client::factory()->create();
        $other = Client::factory()->create();
        $own = SupportTicket::query()->create(['client_id' => $client->id, 'subject' => 'Own ticket', 'body' => 'Need assistance', 'status' => 'open', 'priority' => 'normal']);
        $foreign = SupportTicket::query()->create(['client_id' => $other->id, 'subject' => 'Other ticket', 'body' => 'Private issue', 'status' => 'open', 'priority' => 'normal']);
        $this->actingAs($client->user)->postJson('/api/client/support', ['subject' => 'Created ticket', 'body' => 'Please help with this request.', 'priority' => 'high'])->assertCreated()->assertJsonPath('ticket.subject', 'Created ticket');
        $this->actingAs($client->user)->getJson('/api/client/support')->assertOk()->assertJsonFragment(['id' => $own->id])->assertJsonMissing(['id' => $foreign->id]);
        $this->actingAs($client->user)->getJson("/api/client/support/{$own->id}")->assertOk();
        $this->actingAs($client->user)->getJson("/api/client/support/{$foreign->id}")->assertNotFound();
    }

    public function test_ticket_validation_rejects_whitespace(): void
    {
        $client = Client::factory()->create();
        $this->actingAs($client->user)->postJson('/api/client/support', ['subject' => '   ', 'body' => '   ', 'priority' => 'normal'])->assertUnprocessable()->assertJsonValidationErrors(['subject', 'body']);
    }

    public function test_client_replies_are_scoped_and_closed_tickets_reject_replies(): void
    {
        $client = Client::factory()->create();
        $other = Client::factory()->create();
        $open = SupportTicket::query()->create(['client_id' => $client->id, 'subject' => 'Open ticket', 'body' => 'Need help', 'status' => 'open', 'priority' => 'normal']);
        $closed = SupportTicket::query()->create(['client_id' => $client->id, 'subject' => 'Closed ticket', 'body' => 'Resolved', 'status' => 'closed', 'priority' => 'normal']);
        $foreign = SupportTicket::query()->create(['client_id' => $other->id, 'subject' => 'Private ticket', 'body' => 'Private', 'status' => 'open', 'priority' => 'normal']);

        $this->actingAs($client->user)->postJson("/api/client/support/{$open->id}/replies", ['body' => 'Thank you for your help.'])
            ->assertCreated()
            ->assertJsonPath('reply.body', 'Thank you for your help.')
            ->assertJsonPath('reply.sender.type', 'client');
        $this->actingAs($client->user)->postJson("/api/client/support/{$foreign->id}/replies", ['body' => 'Unauthorized'])->assertNotFound();
        $this->actingAs($client->user)->postJson("/api/client/support/{$closed->id}/replies", ['body' => 'Too late'])->assertUnprocessable();
    }
}
