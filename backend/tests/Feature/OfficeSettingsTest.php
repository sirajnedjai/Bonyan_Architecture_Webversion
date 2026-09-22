<?php

namespace Tests\Feature;

use App\Enums\ContractStatus;
use App\Enums\PaymentStatus;
use App\Enums\ProjectStatus;
use App\Enums\QuotationStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\Contract;
use App\Models\EngineeringOffice;
use App\Models\OfficeCalendarEvent;
use App\Models\Payment;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfficeSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_settings_returns_only_safe_v1_fields_and_deterministic_defaults(): void
    {
        $office = EngineeringOffice::factory()->create();

        $this->actingAs($office->user)->getJson('/api/office/settings')
            ->assertOk()
            ->assertJsonPath('settings.timezone', 'UTC')
            ->assertJsonPath('settings.currency', 'DZD')
            ->assertJsonPath('settings.currency_locked', false)
            ->assertJsonMissingPath('settings.id')
            ->assertJsonMissingPath('settings.engineering_office_id')
            ->assertJsonMissingPath('settings.locale')
            ->assertJsonMissingPath('settings.date_format')
            ->assertJsonMissingPath('settings.notifications')
            ->assertJsonMissingPath('settings.privacy')
            ->assertJsonMissingPath('settings.created_at')
            ->assertJsonMissingPath('settings.updated_at');

        $this->assertDatabaseHas('office_settings', [
            'engineering_office_id' => $office->id,
            'timezone' => 'UTC',
            'currency' => 'DZD',
        ]);
    }

    public function test_options_are_office_protected_and_use_canonical_sources(): void
    {
        $office = EngineeringOffice::factory()->create();

        $this->getJson('/api/office/settings/options')->assertUnauthorized();
        $this->actingAs($office->user)->getJson('/api/office/settings/options')
            ->assertOk()
            ->assertJsonFragment(['value' => 'Africa/Algiers', 'label' => 'Africa/Algiers'])
            ->assertJsonPath('currencies.0.value', 'DZD')
            ->assertJsonPath('currencies.0.label', 'Algerian Dinar');
    }

    public function test_timezone_update_is_validated_and_immediately_used_by_calendar_and_security_without_rewriting_events(): void
    {
        $office = EngineeringOffice::factory()->create();
        $event = OfficeCalendarEvent::query()->create([
            'engineering_office_id' => $office->id,
            'created_by' => $office->user_id,
            'title' => 'Timezone regression event',
            'type' => 'meeting',
            'starts_at' => '2026-09-15 10:00:00',
        ]);

        $this->actingAs($office->user)->putJson('/api/office/settings', ['timezone' => 'Africa/Algiers'])
            ->assertOk()
            ->assertJsonPath('settings.timezone', 'Africa/Algiers');
        $this->actingAs($office->user)->getJson('/api/office/calendar')
            ->assertOk()->assertJsonPath('timezone', 'Africa/Algiers');
        $this->actingAs($office->user)->getJson('/api/office/security')
            ->assertOk()->assertJsonPath('timezone', 'Africa/Algiers');
        $this->assertSame('2026-09-15 10:00:00', $event->fresh()->starts_at->format('Y-m-d H:i:s'));

        $this->actingAs($office->user)->putJson('/api/office/settings', ['timezone' => 'Not/AZone'])
            ->assertUnprocessable()->assertJsonValidationErrors('timezone');
    }

    public function test_deferred_and_unknown_fields_are_rejected(): void
    {
        $office = EngineeringOffice::factory()->create();

        $this->actingAs($office->user)->putJson('/api/office/settings', ['locale' => 'fr'])
            ->assertUnprocessable()->assertJsonValidationErrors('locale');
        $this->actingAs($office->user)->putJson('/api/office/settings', ['currency' => 'EUR'])
            ->assertUnprocessable()->assertJsonValidationErrors('currency');
    }

    public function test_currency_is_deterministic_and_same_value_is_accepted_before_or_after_financial_activity(): void
    {
        $office = EngineeringOffice::factory()->create();

        $this->actingAs($office->user)->putJson('/api/office/settings', ['currency' => 'DZD'])
            ->assertOk()->assertJsonPath('settings.currency', 'DZD')->assertJsonPath('settings.currency_locked', false);

        Quotation::factory()->create([
            'proposer_type' => EngineeringOffice::class,
            'proposer_id' => $office->id,
            'status' => QuotationStatus::Accepted,
        ]);

        $this->actingAs($office->user)->getJson('/api/office/settings')
            ->assertOk()->assertJsonPath('settings.currency_locked', true)
            ->assertJsonPath('settings.currency_lock_reason', 'financial_activity');
        $this->actingAs($office->user)->putJson('/api/office/settings', ['currency' => 'DZD'])
            ->assertOk()->assertJsonPath('settings.currency', 'DZD');
        $this->actingAs($office->user)->putJson('/api/office/settings', ['currency' => 'EUR'])
            ->assertStatus(409)->assertJsonPath('currency_locked', true);
    }

    public function test_contracts_and_payments_also_lock_currency_and_financial_always_returns_dzd(): void
    {
        $office = EngineeringOffice::factory()->create();
        $client = Client::factory()->create();
        $request = ProjectRequest::factory()->create(['client_id' => $client->id]);
        $quotation = Quotation::factory()->create([
            'project_request_id' => $request->id,
            'proposer_type' => EngineeringOffice::class,
            'proposer_id' => $office->id,
            'status' => QuotationStatus::Submitted,
            'amount' => '100.00',
        ]);
        $project = Project::factory()->create([
            'project_request_id' => $request->id,
            'client_id' => $client->id,
            'status' => ProjectStatus::Active,
        ]);
        $contract = Contract::factory()->create([
            'project_id' => $project->id,
            'quotation_id' => $quotation->id,
            'status' => ContractStatus::Active,
            'total_amount' => '100.00',
        ]);
        Payment::factory()->create([
            'contract_id' => $contract->id,
            'status' => PaymentStatus::Paid,
            'amount' => '50.00',
        ]);

        $this->actingAs($office->user)->getJson('/api/office/settings')
            ->assertOk()->assertJsonPath('settings.currency_locked', true);
        $this->actingAs($office->user)->getJson('/api/office/financial')
            ->assertOk()->assertJsonPath('currency', 'DZD');
        $this->actingAs($office->user)->putJson('/api/office/settings', ['currency' => 'EUR'])
            ->assertStatus(409);
        $this->assertSame('100.00', (string) $contract->fresh()->total_amount);
        $this->assertSame('50.00', (string) Payment::findOrFail(1)->amount);
    }

    public function test_office_settings_are_office_only(): void
    {
        $office = EngineeringOffice::factory()->create();
        $client = User::factory()->create(['role' => UserRole::Client]);

        $this->actingAs($client)->getJson('/api/office/settings')->assertForbidden();
    }
}
