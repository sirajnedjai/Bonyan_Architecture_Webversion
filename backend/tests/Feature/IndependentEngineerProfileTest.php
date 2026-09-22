<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Engineer;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\IndependentPortfolio;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class IndependentEngineerProfileTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{0: User, 1: IndependentEngineer} */
    private function independent(array $attributes = []): array
    {
        $user = User::factory()->create(['role' => UserRole::Engineer]);
        $engineer = IndependentEngineer::factory()->create(array_merge([
            'user_id' => $user->id,
            'status' => 'active',
            'verification_status' => 'approved',
            'is_verified' => true,
        ], $attributes));

        return [$user, $engineer];
    }

    public function test_profile_is_a_safe_deliberate_resource_with_provider_scoped_ratings(): void
    {
        $category = Category::factory()->create(['name' => 'Structural Engineering']);
        [$user, $engineer] = $this->independent([
            'category_id' => $category->id,
            'location' => null,
            'city' => 'Legacy City',
            'headline' => 'Structural Engineer',
            'verification_note' => 'Private evidence',
            'hourly_rate' => 900,
        ]);
        $user->update(['location' => 'User location']);
        IndependentPortfolio::create(['independent_engineer_id' => $engineer->id, 'title' => 'Private portfolio']);
        $engineer->ratings()->create(['user_id' => User::factory()->create()->id, 'score' => 4]);
        $engineer->ratings()->create(['user_id' => User::factory()->create()->id, 'score' => 5]);
        $other = IndependentEngineer::factory()->create();
        $other->ratings()->create(['user_id' => User::factory()->create()->id, 'score' => 1]);

        $response = $this->actingAs($user)->getJson('/api/engineer/independent/profile')
            ->assertOk()
            ->assertJsonPath('account.name', $user->name)
            ->assertJsonPath('professional.specialization.id', $category->id)
            ->assertJsonPath('professional.location', 'Legacy City')
            ->assertJsonPath('verification.status', 'approved')
            ->assertJsonPath('verification.verified', true)
            ->assertJsonPath('verification.can_submit_proposals', true)
            ->assertJsonPath('rating.average', 4.5)
            ->assertJsonPath('rating.count', 2);

        foreach (['user_id', 'category_id', 'hourly_rate', 'status', 'verification_note', 'phone', 'email', 'avatar_path', 'portfolios', 'created_at', 'updated_at'] as $field) {
            $response->assertJsonMissingPath($field);
        }
        $response->assertJsonMissingPath('professional.category_id');
    }

    public function test_profile_update_normalizes_supported_fields_and_returns_the_same_safe_shape(): void
    {
        $oldCategory = Category::factory()->create();
        $newCategory = Category::factory()->create(['name' => 'Hydraulics']);
        [$user, $engineer] = $this->independent(['category_id' => $oldCategory->id, 'city' => 'Legacy city', 'location' => null]);
        $user->update(['location' => 'Old user location']);

        $response = $this->actingAs($user)->putJson('/api/engineer/independent/profile', [
            'name' => '  Amina   Bensalem  ',
            'headline' => '  Structural   Lead ',
            'bio' => "  First line\r\nSecond line  ",
            'category_id' => $newCategory->id,
            'location' => '  Algiers   Centre ',
            'years_of_experience' => 6,
            'availability' => 'limited',
            'phone' => 'should-not-be-written',
            'verification_status' => 'approved',
        ])->assertOk()
            ->assertJsonPath('account.name', 'Amina Bensalem')
            ->assertJsonPath('professional.headline', 'Structural Lead')
            ->assertJsonPath('professional.bio', "First line\nSecond line")
            ->assertJsonPath('professional.specialization.id', $newCategory->id)
            ->assertJsonPath('professional.location', 'Algiers Centre')
            ->assertJsonPath('professional.years_of_experience', 6)
            ->assertJsonPath('professional.availability', 'limited');

        $response->assertJsonMissingPath('phone')->assertJsonMissingPath('verification_note');
        $engineer->refresh();
        $user->refresh();
        $this->assertSame('Algiers Centre', $engineer->location);
        $this->assertSame('Legacy city', $engineer->city);
        $this->assertSame('Old user location', $user->location);
        $this->assertNull($engineer->phone);
    }

    public function test_profile_rejects_blank_name_invalid_category_and_invalid_experience(): void
    {
        [$user] = $this->independent();

        $this->actingAs($user)->putJson('/api/engineer/independent/profile', ['name' => '   '])->assertUnprocessable()->assertJsonValidationErrors('name');
        $this->actingAs($user)->putJson('/api/engineer/independent/profile', ['category_id' => 999999])->assertUnprocessable()->assertJsonValidationErrors('category_id');
        $this->actingAs($user)->putJson('/api/engineer/independent/profile', ['years_of_experience' => 81])->assertUnprocessable()->assertJsonValidationErrors('years_of_experience');
    }

    public function test_options_and_client_resource_are_safe_and_follow_profile_updates(): void
    {
        $category = Category::factory()->create(['name' => 'Geotechnical Engineering']);
        [$user, $engineer] = $this->independent(['category_id' => $category->id, 'location' => 'Algiers', 'headline' => 'Geotechnical Engineer', 'years_of_experience' => 3]);
        $engineer->ratings()->create(['user_id' => User::factory()->create()->id, 'score' => 5]);
        $client = User::factory()->create(['role' => UserRole::Client]);
        $client->clientProfile()->create();

        $this->actingAs($user)->getJson('/api/engineer/independent/profile/options')
            ->assertOk()
            ->assertJsonFragment(['id' => $category->id, 'name' => $category->name])
            ->assertJsonPath('availability.0', 'available');

        $this->actingAs($user)->putJson('/api/engineer/independent/profile', [
            'name' => 'Updated Engineer',
            'headline' => 'Updated specialist',
            'bio' => 'Updated biography',
            'category_id' => $category->id,
            'location' => 'Oran',
            'years_of_experience' => 8,
        ])->assertOk();

        $response = $this->actingAs($client)->getJson('/api/client/independent-engineers/'.$engineer->id)
            ->assertOk()
            ->assertJsonPath('engineer.name', 'Updated Engineer')
            ->assertJsonPath('engineer.headline', 'Updated specialist')
            ->assertJsonPath('engineer.bio', 'Updated biography')
            ->assertJsonPath('engineer.location', 'Oran')
            ->assertJsonPath('engineer.specialization.id', $category->id)
            ->assertJsonPath('engineer.rating.average', 5)
            ->assertJsonPath('engineer.rating.count', 1)
            ->assertJsonPath('engineer.completed_projects_count', 0)
            ->assertJsonPath('engineer.years_of_experience', 8);

        foreach (['avatar_path', 'email', 'phone', 'verification_note', 'reviews_count', 'user_id', 'category_id', 'contracts', 'payments'] as $field) {
            $response->assertJsonMissingPath('engineer.'.$field);
        }
    }

    public function test_profile_and_options_require_the_independent_workspace(): void
    {
        [$independent] = $this->independent();
        $officeEngineer = User::factory()->create(['role' => UserRole::Engineer]);
        Engineer::create(['user_id' => $officeEngineer->id, 'engineering_office_id' => EngineeringOffice::factory()->create()->id, 'full_name' => 'Office Engineer']);
        $unresolved = User::factory()->create(['role' => UserRole::Engineer]);
        $users = [$officeEngineer, $unresolved, User::factory()->create(['role' => UserRole::Client]), User::factory()->create(['role' => UserRole::Office]), User::factory()->create(['role' => UserRole::Admin])];

        foreach ($users as $user) {
            $this->actingAs($user)->getJson('/api/engineer/independent/profile')->assertForbidden();
            $this->actingAs($user)->getJson('/api/engineer/independent/profile/options')->assertForbidden();
            $this->actingAs($user)->putJson('/api/engineer/independent/profile', ['headline' => 'Nope'])->assertForbidden();
        }
        Auth::logout();
        $this->getJson('/api/engineer/independent/profile')->assertUnauthorized();
        $this->getJson('/api/engineer/independent/profile/options')->assertUnauthorized();

        $this->actingAs($independent)->getJson('/api/engineer/independent/profile')->assertOk();
    }
}
