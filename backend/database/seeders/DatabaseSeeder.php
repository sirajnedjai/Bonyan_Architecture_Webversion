<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $seeders = [
            CategorySeeder::class,
        ];

        if (! app()->environment('production')) {
            array_splice($seeders, 1, 0, [AdminUserSeeder::class]);
            $seeders[] = DemoDataSeeder::class;
        }

        $this->call($seeders);
    }
}
