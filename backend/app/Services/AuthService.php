<?php

namespace App\Services;

use App\Actions\RegisterUserAction;
use App\DTOs\RegisterUserData;
use App\Models\User;

class AuthService
{
    public function __construct(
        protected RegisterUserAction $registerUserAction,
    ) {}

    public function register(RegisterUserData $data): User
    {
        return $this->registerUserAction->execute($data);
    }
}
