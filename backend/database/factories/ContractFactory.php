<?php

namespace Database\Factories;

use App\Enums\ContractStatus;
use App\Models\Contract;
use App\Models\Project;
use App\Models\Quotation;
use Illuminate\Database\Eloquent\Factories\Factory;

class ContractFactory extends Factory
{
    protected $model = Contract::class;

    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'quotation_id' => Quotation::factory(),
            'signed_at' => fake()->dateTimeBetween('-1 month', 'now'),
            'status' => fake()->randomElement(array_map(fn (ContractStatus $status) => $status->value, ContractStatus::cases())),
            'terms' => fake()->paragraphs(2, true),
            'total_amount' => fake()->randomFloat(2, 1000, 90000),
        ];
    }
}
