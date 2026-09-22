<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Client;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_settings_are_created_for_and_updated_by_the_authenticated_client_only(): void
    {
        $client = Client::factory()->create();
        $other = Client::factory()->create();

        $this->actingAs($client->user)->getJson('/api/client/settings')
            ->assertOk()
            ->assertJsonPath('settings.locale', 'en')
            ->assertJsonPath('settings.timezone', 'UTC')
            ->assertJsonPath('settings.date_format', 'Y-m-d');

        $this->actingAs($client->user)->putJson('/api/client/settings', [
            'locale' => 'fr', 'timezone' => 'Africa/Algiers', 'date_format' => 'd/m/Y', 'role' => 'admin',
        ])->assertOk()->assertJsonPath('settings.timezone', 'Africa/Algiers');

        $this->assertDatabaseHas('client_settings', ['client_id' => $client->id, 'locale' => 'fr', 'timezone' => 'Africa/Algiers', 'date_format' => 'd/m/Y']);
        $this->assertDatabaseMissing('client_settings', ['client_id' => $other->id, 'timezone' => 'Africa/Algiers']);
        $this->assertSame(UserRole::Client, $client->user->fresh()->role);
    }

    public function test_non_clients_cannot_read_or_update_client_settings(): void
    {
        foreach ([UserRole::Office, UserRole::Engineer, UserRole::Admin] as $role) {
            $user = User::factory()->create(['role' => $role]);
            $this->actingAs($user)->getJson('/api/client/settings')->assertForbidden();
            $this->actingAs($user)->putJson('/api/client/settings', ['timezone' => 'Africa/Algiers'])->assertForbidden();
        }
    }
}
