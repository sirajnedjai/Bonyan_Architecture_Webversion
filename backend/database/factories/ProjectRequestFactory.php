<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\Client;
use App\Models\ProjectRequest;
use Illuminate\Database\Eloquent\Factories\Factory;

class ProjectRequestFactory extends Factory
{
    protected $model = ProjectRequest::class;

    public function definition(): array
    {
        return [
            'client_id' => Client::factory(),
            'category_id' => Category::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->paragraph(),
            'budget' => fake()->randomFloat(2, 500, 50000),
            'target_execution_date' => fake()->dateTimeBetween('+1 week', '+6 months'),
            'requested_for_future' => fake()->boolean(35),
        ];
    }
}
