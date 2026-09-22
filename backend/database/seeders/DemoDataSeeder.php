<?php

namespace Database\Seeders;

use App\Models\Client;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Models\OfficeSpecialization;
use App\Models\ProjectRequest;
use App\Models\Quotation;
use Illuminate\Database\Seeder;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        Client::factory()->count(3)->create();
        EngineeringOffice::factory()
            ->count(3)
            ->create()
            ->each(function (EngineeringOffice $office): void {
                collect(fake()->randomElements(
                    ['Structural', 'Architectural', 'MEP', 'High-Rise', 'Seismic', 'Sustainable', 'Civil', 'Industrial'],
                    fake()->numberBetween(2, 3)
                ))->each(function (string $label) use ($office): void {
                    OfficeSpecialization::query()->firstOrCreate([
                        'office_id' => $office->id,
                        'label' => $label,
                    ]);
                });
            });
        IndependentEngineer::factory()->count(4)->create();
        ProjectRequest::factory()->count(5)->create();
        Quotation::factory()->count(5)->create();
    }
}
