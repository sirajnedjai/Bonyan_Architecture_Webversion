<?php
namespace Tests\Feature;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
class PublicMarketplaceTest extends TestCase
{
    use RefreshDatabase;
    public function test_public_directory_excludes_ineligible_profiles_and_private_fields(): void
    {
        $office = EngineeringOffice::factory()->create(['is_verified' => true]);
        EngineeringOffice::factory()->create(['is_verified' => false]);
        $engineer = IndependentEngineer::factory()->create(['is_verified' => true, 'status' => 'active']);
        Engineer::query()->create(['user_id' => $engineer->user_id, 'full_name' => $engineer->user->name, 'status' => 'active']);
        $affiliated = IndependentEngineer::factory()->create(['is_verified' => true, 'status' => 'active']);
        Engineer::query()->create(['user_id' => $affiliated->user_id, 'full_name' => $affiliated->user->name, 'status' => 'active', 'engineering_office_id' => $office->id]);
        $this->getJson('/api/marketplace/offices')->assertOk()->assertJsonPath('total', 1)->assertJsonPath('results.data.0.id', $office->id)->assertJsonMissingPath('results.data.0.phone');
        $this->getJson('/api/marketplace/engineers')->assertOk()->assertJsonPath('total', 1)->assertJsonPath('results.data.0.id', $engineer->id)->assertJsonMissingPath('results.data.0.email');
        $this->getJson('/api/marketplace/engineers?search=nomatch')->assertOk()->assertJsonCount(0, 'results.data');
    }
    public function test_unverified_are_discoverable_but_suspension_and_missing_profiles_are_excluded(): void
    {
        $visible = IndependentEngineer::factory()->create(['is_verified' => true, 'status' => 'active', 'bio' => null]);
        Engineer::query()->create(['user_id' => $visible->user_id, 'full_name' => $visible->user->name, 'status' => 'active']);
        $second = IndependentEngineer::factory()->create(['is_verified' => true, 'status' => 'active']);
        Engineer::query()->create(['user_id' => $second->user_id, 'full_name' => $second->user->name, 'status' => 'active']);
        $unverified = IndependentEngineer::factory()->create(['is_verified' => false, 'verification_status' => 'not_submitted', 'status' => 'active']);
        Engineer::query()->create(['user_id' => $unverified->user_id, 'full_name' => $unverified->user->name, 'status' => 'active']);
        $suspended = IndependentEngineer::factory()->create(['is_verified' => true, 'status' => 'active']);
        $suspended->user->update(['is_active' => false]);
        Engineer::query()->create(['user_id' => $suspended->user_id, 'full_name' => $suspended->user->name, 'status' => 'active']);
        IndependentEngineer::factory()->create(['is_verified' => true, 'status' => 'active']);
        $response = $this->getJson('/api/marketplace/engineers')->assertOk()->assertJsonPath('total', 3)->assertJsonCount(3, 'results.data');
        $ids = array_column($response->json('results.data'), 'id');
        $this->assertContains($visible->id, $ids);
        $this->assertContains($second->id, $ids);
        $this->assertContains($unverified->id, $ids);
        $this->getJson("/api/marketplace/engineers/{$unverified->id}")->assertOk()->assertJsonPath('results.data.0.verification_status', 'not_verified')->assertJsonPath('results.data.0.verified', false);
        $this->assertNotContains($suspended->id, $ids);
        $this->getJson('/api/marketplace/engineers?search=nomatch')->assertOk()->assertJsonPath('total', 3)->assertJsonCount(0, 'results.data');
    }
    public function test_public_profile_only_exposes_public_portfolio_and_rejects_inaccessible_profiles(): void
    {
        $engineer = IndependentEngineer::factory()->create(['is_verified' => false, 'status' => 'active']);
        $profile = Engineer::query()->create(['user_id' => $engineer->user_id, 'full_name' => $engineer->user->name, 'status' => 'active']);
        $engineer->portfolios()->create(['title' => 'Public work', 'is_public' => true]);
        $engineer->portfolios()->create(['title' => 'Private work', 'is_public' => false]);
        $this->getJson("/api/marketplace/engineers/{$engineer->id}")->assertOk()->assertJsonPath('results.data.0.portfolio.0.title', 'Public work')->assertJsonCount(1, 'results.data.0.portfolio')->assertJsonMissing(['title' => 'Private work'])->assertJsonMissingPath('results.data.0.email')->assertJsonMissingPath('results.data.0.phone');
        $profile->delete();
        $this->getJson("/api/marketplace/engineers/{$engineer->id}")->assertNotFound();
        $this->getJson('/api/marketplace/engineers/999999')->assertNotFound();
    }
}
