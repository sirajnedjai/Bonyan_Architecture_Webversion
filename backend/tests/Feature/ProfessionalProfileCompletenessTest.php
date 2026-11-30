<?php

namespace Tests\Feature;

use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Services\ProfessionalProfileCompleteness;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfessionalProfileCompletenessTest extends TestCase
{
    use RefreshDatabase;

    public function test_engineer_progress_uses_saved_public_information_and_does_not_change_verification(): void
    {
        $engineer = IndependentEngineer::factory()->create(['is_verified' => false, 'verification_status' => 'not_submitted', 'status' => 'active', 'bio' => null]);
        Engineer::query()->create(['user_id' => $engineer->user_id, 'full_name' => $engineer->user->name, 'status' => 'active']);
        $before = app(ProfessionalProfileCompleteness::class)->engineer($engineer);
        $this->assertContains('Biography', $before['missing']);
        $this->assertContains('Public portfolio', $before['missing']);
        $engineer->portfolios()->create(['title' => 'Private project', 'is_public' => false]);
        $this->assertSame($before, app(ProfessionalProfileCompleteness::class)->engineer($engineer));
        $engineer->portfolios()->create(['title' => 'Public project', 'is_public' => true]);
        $this->assertGreaterThan($before['percentage'], app(ProfessionalProfileCompleteness::class)->engineer($engineer)['percentage']);
        $this->actingAs($engineer->user)->getJson('/api/engineer/independent/profile')->assertOk()->assertJsonPath('verification.verified', false)->assertJsonPath('public_profile_url', '/independent-engineers/'.$engineer->id);
    }

    public function test_office_progress_uses_its_own_data_and_preview_respects_visibility(): void
    {
        $office = EngineeringOffice::factory()->create(['is_verified' => false, 'description' => null, 'logo_path' => null]);
        $this->actingAs($office->user)->getJson('/api/office/profile')->assertOk()->assertJsonPath('public_profile_url', null)->assertJsonPath('completeness.missing.0', 'Professional description');
        $office->update(['is_verified' => true, 'description' => 'Profile description']);
        $this->actingAs($office->user)->getJson('/api/office/profile')->assertOk()->assertJsonPath('public_profile_url', '/engineering-offices/'.$office->id);
    }
}
