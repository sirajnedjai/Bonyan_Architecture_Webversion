<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Conversation;
use App\Models\EngineeringOffice;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientMessagesAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_messages_are_participant_scoped_for_listing_detail_and_sending(): void
    {
        $clientA = Client::factory()->create();
        $clientB = Client::factory()->create();
        $office = EngineeringOffice::factory()->create();
        $conversation = Conversation::create(['subject' => 'Client A project']);
        $conversation->participants()->attach([$clientA->user_id, $office->user_id]);

        $this->actingAs($clientA->user)->getJson('/api/client/messages')
            ->assertOk()
            ->assertJsonPath('conversations.data.0.id', $conversation->id);
        $this->actingAs($clientA->user)->getJson("/api/client/messages/{$conversation->id}")->assertOk();
        $this->actingAs($clientA->user)->postJson("/api/client/messages/{$conversation->id}", ['body' => '  Client update  '])
            ->assertCreated()
            ->assertJsonPath('message.body', 'Client update');

        $this->actingAs($clientB->user)->getJson("/api/client/messages/{$conversation->id}")->assertNotFound();
        $this->actingAs($clientB->user)->postJson("/api/client/messages/{$conversation->id}", ['body' => 'No access'])->assertNotFound();
        $this->actingAs($office->user)->getJson('/api/client/messages')->assertForbidden();
    }
}
