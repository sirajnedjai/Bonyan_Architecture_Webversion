<?php

namespace Database\Factories;

use App\Enums\QuotationStatus;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use Illuminate\Database\Eloquent\Factories\Factory;

class QuotationFactory extends Factory
{
    protected $model = Quotation::class;

    public function definition(): array
    {
        $useOffice = fake()->boolean();

        return [
            'project_request_id' => ProjectRequest::factory(),
            'proposer_type' => $useOffice ? EngineeringOffice::class : IndependentEngineer::class,
            'proposer_id' => $useOffice ? EngineeringOffice::factory() : IndependentEngineer::factory(),
            'amount' => fake()->randomFloat(2, 500, 70000),
            'summary' => fake()->paragraph(),
            'status' => fake()->randomElement(array_map(fn (QuotationStatus $status) => $status->value, QuotationStatus::cases())),
            'valid_until' => fake()->dateTimeBetween('+1 week', '+3 months'),
        ];
    }
}
