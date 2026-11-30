<?php

namespace App\Actions;

use App\DTOs\RegisterUserData;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class RegisterUserAction
{
    public function execute(RegisterUserData $data): User
    {
        return DB::transaction(function () use ($data): User {
            $user = User::query()->create([
                'name' => $data->name,
                'email' => $data->email,
                'password' => Hash::make($data->password),
                'role' => $data->role,
            ]);

            match ($data->role) {
                UserRole::Client => $user->clientProfile()->create(),
                UserRole::Office => $user->engineeringOffice()->create([
                    'name' => $data->name.' Office',
                ]),
                UserRole::Engineer => $this->createEngineerProfiles($user),
                default => null,
            };

            return $user;
        });
    }
    private function createEngineerProfiles(User $user): void
    {
        $user->independentEngineer()->create(['headline' => 'Independent Engineer']);
        $user->engineerProfile()->create(['full_name' => $user->name]);
    }
}
