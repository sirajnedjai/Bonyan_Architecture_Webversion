<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\EngineeringOffice;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientOfficeDirectoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_directory_exposes_only_verified_offices_and_hides_unverified_profiles(): void
    {
        $client = Client::factory()->create();
        $visible = EngineeringOffice::factory()->create(['is_verified' => true]);
        $hidden = EngineeringOffice::factory()->create(['is_verified' => false]);

        $this->actingAs($client->user)
            ->getJson('/api/client/offices')
            ->assertOk()
            ->assertJsonPath('offices.data.0.id', $visible->id)
            ->assertJsonMissing(['id' => $hidden->id]);

        $this->actingAs($client->user)
            ->getJson("/api/client/offices/{$visible->id}")
            ->assertOk()
            ->assertJsonPath('office.id', $visible->id)
            ->assertJsonMissingPath('office.user_id')
            ->assertJsonMissingPath('office.owner_id')
            ->assertJsonMissingPath('office.engineering_office_id');

        $this->actingAs($client->user)
            ->getJson("/api/client/offices/{$hidden->id}")
            ->assertNotFound();
    }
}
