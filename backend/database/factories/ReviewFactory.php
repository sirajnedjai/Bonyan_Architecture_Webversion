<?php

namespace Database\Factories;

use App\Models\EngineeringOffice;
use App\Models\Project;
use App\Models\Review;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class ReviewFactory extends Factory
{
    protected $model = Review::class;

    public function definition(): array
    {
        return [
            'author_id' => User::factory(),
            'project_id' => Project::factory(),
            'reviewable_type' => EngineeringOffice::class,
            'reviewable_id' => EngineeringOffice::factory(),
            'title' => fake()->sentence(3),
            'body' => fake()->paragraph(),
        ];
    }
}
