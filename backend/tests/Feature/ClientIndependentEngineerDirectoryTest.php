<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientIndependentEngineerDirectoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_clients_only_discover_active_verified_independent_engineers(): void
    {
        $client = Client::factory()->create();
        $visible = IndependentEngineer::factory()->create(['is_verified' => true, 'status' => 'active']);
        $inactive = IndependentEngineer::factory()->create(['is_verified' => true, 'status' => 'suspended']);
        $unverified = IndependentEngineer::factory()->create(['is_verified' => false, 'verification_status' => 'not_submitted']);
        $officeEngineer = IndependentEngineer::factory()->create(['is_verified' => true, 'status' => 'active']);
        $office = EngineeringOffice::factory()->create();
        Engineer::query()->create([
            'user_id' => $officeEngineer->user_id,
            'engineering_office_id' => $office->id,
            'full_name' => $officeEngineer->user->name,
            'status' => 'active',
        ]);

        $this->actingAs($client->user)
            ->getJson('/api/client/independent-engineers')
            ->assertOk()
            ->assertJsonPath('engineers.data.0.id', $visible->id)
            ->assertJsonMissing(['id' => $inactive->id])
            ->assertJsonMissing(['id' => $unverified->id])
            ->assertJsonMissing(['id' => $officeEngineer->id]);

        $this->actingAs($client->user)->getJson("/api/client/independent-engineers/{$visible->id}")
            ->assertOk()
            ->assertJsonPath('engineer.id', $visible->id)
            ->assertJsonMissingPath('engineer.user_id')
            ->assertJsonMissingPath('engineer.engineering_office_id')
            ->assertJsonMissingPath('engineer.user');
        $this->actingAs($client->user)->getJson("/api/client/independent-engineers/{$officeEngineer->id}")->assertNotFound();
    }
}
