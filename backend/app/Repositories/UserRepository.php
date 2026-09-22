<?php

namespace App\Repositories;

use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

class UserRepository
{
    public function findByEmail(string $email): ?User
    {
        return User::query()->where('email', $email)->first();
    }

    public function allVerified(): Collection
    {
        return User::query()->whereNotNull('email_verified_at')->get();
    }
}
