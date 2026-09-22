<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->environment('production')) {
            return;
        }

        User::query()->firstOrCreate(
            ['email' => 'admin@bonyan.local'],
            [
                'name' => 'BONYAN Admin',
                'password' => Hash::make('Password123'),
                'role' => UserRole::Admin,
                'email_verified_at' => now(),
            ]
        );
    }
}
