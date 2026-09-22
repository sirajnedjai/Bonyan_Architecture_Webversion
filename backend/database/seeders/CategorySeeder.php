<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            'Structural Engineering',
            'Civil Engineering',
            'Mechanical Engineering',
            'Electrical Engineering',
            'Architecture',
            'Project Management',
        ] as $name) {
            Category::query()->firstOrCreate(
                ['slug' => Str::slug($name)],
                ['name' => $name, 'description' => $name.' services']
            );
        }
    }
}
