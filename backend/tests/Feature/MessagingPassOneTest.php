<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Conversation;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\Message;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MessagingPassOneTest extends TestCase
{
    use RefreshDatabase;

    private function conversation(array $participants, ?string $subject = 'Project discussion'): Conversation
    {
        $conversation = Conversation::create(['subject' => $subject]);
        $conversation->participants()->attach(collect($participants)->pluck('id'));

        return $conversation;
    }

    public function test_office_list_and_detail_use_safe_paginated_resources(): void
    {
        $office = EngineeringOffice::factory()->create();
        $client = Client::factory()->create();
        $conversation = $this->conversation([$office->user, $client->user], '  Client discussion  ');
        Message::factory()->create(['conversation_id' => $conversation->id, 'sender_id' => $client->user_id, 'body' => "Latest\nmessage"]);

        $this->actingAs($office->user)->getJson('/api/office/messages')
            ->assertOk()
            ->assertJsonPath('conversations.data.0.title', 'Client discussion')
            ->assertJsonPath('conversations.data.0.last_message.body_preview', 'Latest message')
            ->assertJsonMissingPath('conversations.data.0.participants.0.email')
            ->assertJsonMissingPath('conversations.data.0.last_message.sender_id');

        $this->actingAs($office->user)->getJson("/api/office/messages/{$conversation->id}")
            ->assertOk()
            ->assertJsonPath('conversation.id', $conversation->id)
            ->assertJsonPath('messages.per_page', 50)
            ->assertJsonPath('messages.data.0.sender.name', $client->user->name)
            ->assertJsonMissingPath('messages.data.0.sender_id')
            ->assertJsonMissingPath('messages.data.0.conversation_id')
            ->assertJsonMissingPath('messages.data.0.project_id')
            ->assertJsonMissingPath('messages.data.0.read_at');
    }

    public function test_list_orders_by_latest_message_and_uses_empty_conversation_fallback(): void
    {
        $office = EngineeringOffice::factory()->create();
        $client = Client::factory()->create();
        $empty = $this->conversation([$office->user, $client->user], 'Empty');
        $older = $this->conversation([$office->user, $client->user], 'Older');
        $newer = $this->conversation([$office->user, $client->user], 'Newer');
        $empty->forceFill(['created_at' => now()->subDays(5), 'updated_at' => now()->subDays(5)])->save();
        Message::factory()->create(['conversation_id' => $older->id, 'sender_id' => $client->user_id, 'body' => 'older', 'created_at' => now()->subDays(4), 'updated_at' => now()->subDays(4)]);
        Message::factory()->create(['conversation_id' => $newer->id, 'sender_id' => $client->user_id, 'body' => 'newer', 'created_at' => now()->subDays(3), 'updated_at' => now()->subDays(3)]);

        $response = $this->actingAs($office->user)->getJson('/api/office/messages')->assertOk();
        $ids = collect($response->json('conversations.data'))->pluck('id')->all();
        $this->assertSame($newer->id, $ids[0]);
        $this->assertLessThan(array_search($empty->id, $ids, true), array_search($older->id, $ids, true));

        $this->actingAs($office->user)->postJson("/api/office/messages/{$older->id}", ['body' => 'most recent'])
            ->assertCreated();
        $this->actingAs($office->user)->getJson('/api/office/messages')
            ->assertJsonPath('conversations.data.0.id', $older->id);
    }

    public function test_message_history_is_newest_first_and_paginated(): void
    {
        $office = EngineeringOffice::factory()->create();
        $client = Client::factory()->create();
        $conversation = $this->conversation([$office->user, $client->user]);
        foreach (range(1, 51) as $number) {
            Message::factory()->create([
                'conversation_id' => $conversation->id,
                'sender_id' => $client->user_id,
                'body' => "message {$number}",
                'created_at' => now()->subSeconds(52 - $number),
                'updated_at' => now()->subSeconds(52 - $number),
            ]);
        }

        $this->actingAs($office->user)->getJson("/api/office/messages/{$conversation->id}")
            ->assertOk()
            ->assertJsonPath('messages.total', 51)
            ->assertJsonPath('messages.per_page', 50)
            ->assertJsonPath('messages.data.0.body', 'message 51')
            ->assertJsonPath('messages.data.49.body', 'message 2');
    }

    public function test_send_requires_participation_and_non_whitespace_plain_text(): void
    {
        $office = EngineeringOffice::factory()->create();
        $client = Client::factory()->create();
        $outsider = EngineeringOffice::factory()->create();
        $conversation = $this->conversation([$office->user, $client->user]);

        $this->actingAs($office->user)->postJson("/api/office/messages/{$conversation->id}", ['body' => '  A plain-text update  '])
            ->assertCreated()
            ->assertJsonPath('message.body', 'A plain-text update')
            ->assertJsonPath('message.mine', true)
            ->assertJsonMissingPath('message.sender_id')
            ->assertJsonMissingPath('message.conversation_id');
        $this->actingAs($office->user)->postJson("/api/office/messages/{$conversation->id}", ['body' => " \n\t "])->assertUnprocessable()->assertJsonValidationErrors('body');
        $this->actingAs($office->user)->postJson("/api/office/messages/{$conversation->id}", ['body' => str_repeat('a', 10000)])->assertCreated();
        $this->actingAs($office->user)->postJson("/api/office/messages/{$conversation->id}", ['body' => str_repeat('a', 10001)])->assertUnprocessable();
        $this->actingAs($outsider->user)->postJson("/api/office/messages/{$conversation->id}", ['body' => 'No access'])->assertNotFound();
    }

    public function test_workspace_and_cross_office_authorization_remain_participant_based(): void
    {
        $officeA = EngineeringOffice::factory()->create();
        $officeB = EngineeringOffice::factory()->create();
        $client = Client::factory()->create();
        $conversation = $this->conversation([$officeB->user, $client->user]);

        $this->actingAs($officeA->user)->getJson("/api/office/messages/{$conversation->id}")->assertNotFound();
        $this->actingAs($client->user)->getJson("/api/client/messages/{$conversation->id}")->assertOk();
        $this->actingAs($client->user)->getJson('/api/office/messages')->assertForbidden();
        $this->actingAs($officeA->user)->getJson('/api/client/messages')->assertForbidden();
        auth()->logout();
        $this->getJson("/api/office/messages/{$conversation->id}")->assertUnauthorized();

        $conversation->participants()->attach($officeA->user_id);
        $this->actingAs($officeA->user)->getJson("/api/office/messages/{$conversation->id}")->assertOk();
    }

    public function test_removed_office_engineer_loses_office_access_but_persisted_membership_can_resurface_independently(): void
    {
        $office = EngineeringOffice::factory()->create();
        $user = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = Engineer::create(['user_id' => $user->id, 'engineering_office_id' => $office->id, 'full_name' => $user->name, 'status' => 'active']);
        $conversation = $this->conversation([$office->user, $user]);

        $this->actingAs($user)->getJson("/api/engineer/office/messages/{$conversation->id}")->assertOk();
        $this->actingAs($office->user)->deleteJson("/api/office/engineers/{$engineer->id}/membership")->assertOk();
        $this->actingAs($user)->getJson("/api/engineer/office/messages/{$conversation->id}")->assertForbidden();

        IndependentEngineer::factory()->create(['user_id' => $user->id, 'status' => 'active']);
        $this->actingAs($user)->getJson("/api/engineer/independent/messages/{$conversation->id}")->assertOk();
    }
}
