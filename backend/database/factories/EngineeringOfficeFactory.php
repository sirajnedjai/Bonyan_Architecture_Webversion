<?php

namespace Database\Factories;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\EngineeringOffice;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class EngineeringOfficeFactory extends Factory
{
    protected $model = EngineeringOffice::class;

    public function definition(): array
    {
        $name = fake()->company().' Engineering';

        return [
            'user_id' => User::factory()->state(['role' => UserRole::Office->value]),
            'category_id' => Category::factory(),
            'name' => $name,
            'headline' => fake()->sentence(4),
            'description' => fake()->paragraph(),
            'slug' => Str::slug($name).'-'.fake()->unique()->numerify('###'),
            'tagline' => fake()->catchPhrase(),
            'website' => fake()->url(),
            'phone' => fake()->phoneNumber(),
            'city' => fake()->city(),
            'logo_path' => null,
            'cover_image_path' => null,
            'hq_city' => fake()->city(),
            'hq_country' => fake()->country(),
            'rating' => fake()->randomFloat(2, 4.0, 5.0),
            'projects_count' => fake()->numberBetween(10, 450),
            'years_active' => fake()->numberBetween(2, 25),
            'satisfaction_rate' => fake()->randomFloat(2, 85, 100),
            'verification_status' => 'not_submitted',
            'is_verified' => false,
        ];
    }
}
