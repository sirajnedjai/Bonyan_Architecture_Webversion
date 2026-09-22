<?php

namespace Database\Seeders;

use App\Models\EngineeringOffice;
use App\Models\OfficeSpecialization;
use Illuminate\Database\Seeder;

class EngineeringOfficeSeeder extends Seeder
{
    public function run(): void
    {
        EngineeringOffice::factory()
            ->count(24)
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
    }
}
