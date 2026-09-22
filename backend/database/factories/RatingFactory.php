<?php

namespace Database\Factories;

use App\Models\IndependentEngineer;
use App\Models\Rating;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class RatingFactory extends Factory
{
    protected $model = Rating::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'rateable_type' => IndependentEngineer::class,
            'rateable_id' => IndependentEngineer::factory(),
            'score' => fake()->numberBetween(1, 5),
            'comment' => fake()->sentence(),
        ];
    }
}
