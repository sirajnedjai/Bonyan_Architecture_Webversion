<?php

namespace Database\Factories;

use App\Enums\ProjectStatus;
use App\Models\Category;
use App\Models\Client;
use App\Models\Project;
use App\Models\ProjectRequest;
use Illuminate\Database\Eloquent\Factories\Factory;

class ProjectFactory extends Factory
{
    protected $model = Project::class;

    public function definition(): array
    {
        return [
            'project_request_id' => ProjectRequest::factory(),
            'client_id' => Client::factory(),
            'category_id' => Category::factory(),
            'title' => fake()->sentence(5),
            'description' => fake()->paragraph(),
            'status' => fake()->randomElement(array_map(fn (ProjectStatus $status) => $status->value, ProjectStatus::cases())),
            'starts_at' => fake()->dateTimeBetween('-1 month', '+1 month'),
            'ends_at' => fake()->dateTimeBetween('+1 month', '+6 months'),
        ];
    }
}
