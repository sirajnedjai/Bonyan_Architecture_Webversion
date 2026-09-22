<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\Client;
use App\Models\ExecutionRequest;
use App\Models\ProjectRequest;
use Illuminate\Database\Eloquent\Factories\Factory;

class ExecutionRequestFactory extends Factory
{
    protected $model = ExecutionRequest::class;

    public function definition(): array
    {
        return [
            'project_request_id' => ProjectRequest::factory(),
            'client_id' => Client::factory(),
            'category_id' => Category::factory(),
            'preferred_date' => fake()->dateTimeBetween('+1 week', '+6 months'),
            'notes' => fake()->sentence(),
        ];
    }
}
