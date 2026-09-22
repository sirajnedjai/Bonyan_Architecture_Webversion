<?php

namespace Database\Factories;

use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\OfficeEngineer;
use Illuminate\Database\Eloquent\Factories\Factory;

class OfficeEngineerFactory extends Factory
{
    protected $model = OfficeEngineer::class;

    public function definition(): array
    {
        return [
            'engineering_office_id' => EngineeringOffice::factory(),
            'independent_engineer_id' => IndependentEngineer::factory(),
            'title' => fake()->jobTitle(),
            'joined_at' => fake()->date(),
            'left_at' => null,
            'is_primary' => fake()->boolean(20),
        ];
    }
}
