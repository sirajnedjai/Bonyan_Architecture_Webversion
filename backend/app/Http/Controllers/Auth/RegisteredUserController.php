<?php

namespace App\Http\Controllers\Auth;

use App\DTOs\RegisterUserData;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Services\AuthService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\JsonResponse;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Validation\ValidationException;
use App\Models\User;
use Illuminate\Support\Facades\Auth;

class RegisteredUserController extends Controller
{
    public function __construct(
        protected AuthService $authService,
    ) {}

    public function create(): JsonResponse
    {
        return response()->json(['message' => 'Register endpoint placeholder']);
    }

    public function store(RegisterRequest $request): JsonResponse
    {
        try {
            $user = $this->authService->register(RegisterUserData::fromArray($request->validated()));
        } catch (UniqueConstraintViolationException $exception) {
            if (! User::query()->where('email', $request->input('email'))->exists()) {
                throw $exception;
            }
            throw ValidationException::withMessages(['email' => 'The email has already been taken.']);
        }

        event(new Registered($user));

        if ($request->hasSession()) {
            Auth::login($user);
        }

        return response()->json([
            'success' => true,
            'message' => 'Registration successful.',
            'user' => [
                'id' => (string) $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->value,
            ],
        ], 201);
    }
}
