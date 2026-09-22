<?php

namespace Database\Factories;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\IndependentEngineer;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class IndependentEngineerFactory extends Factory
{
    protected $model = IndependentEngineer::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory()->state(['role' => UserRole::Engineer->value]),
            'category_id' => Category::factory(),
            'headline' => fake()->jobTitle(),
            'bio' => fake()->paragraph(),
            'years_of_experience' => fake()->numberBetween(1, 20),
            'hourly_rate' => fake()->randomFloat(2, 20, 200),
            'city' => fake()->city(),
            'is_verified' => fake()->boolean(60),
        ];
    }
}
