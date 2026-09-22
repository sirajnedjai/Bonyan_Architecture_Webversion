<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\EngineeringOffice;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ClientSecurityAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_security_returns_only_safe_metadata_for_own_sessions(): void
    {
        $this->getJson('/api/client/security')->assertUnauthorized();
        $clientA = Client::factory()->create();
        $clientB = Client::factory()->create();
        $office = EngineeringOffice::factory()->create();
        DB::table('sessions')->insert([
            ['id' => 'client-a-session', 'user_id' => $clientA->user_id, 'ip_address' => '203.0.113.10', 'user_agent' => 'Firefox', 'payload' => 'sensitive-session-payload', 'last_activity' => now()->timestamp],
            ['id' => 'client-b-session', 'user_id' => $clientB->user_id, 'ip_address' => '203.0.113.11', 'user_agent' => 'Safari', 'payload' => 'foreign-sensitive-payload', 'last_activity' => now()->timestamp],
        ]);

        $this->actingAs($clientA->user)->getJson('/api/client/security')
            ->assertOk()
            ->assertJsonPath('sessions.0.ip_address', '203.0.113.10')
            ->assertJsonPath('sessions.0.user_agent', 'Firefox')
            ->assertJsonMissingPath('sessions.0.id')
            ->assertJsonMissingPath('sessions.0.user_id')
            ->assertJsonMissingPath('sessions.0.payload')
            ->assertJsonMissingPath('sessions.0.last_activity')
            ->assertJsonMissing(['203.0.113.11', 'foreign-sensitive-payload']);
        $this->actingAs($office->user)->getJson('/api/client/security')->assertForbidden();
    }
}
