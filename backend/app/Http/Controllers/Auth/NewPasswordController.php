<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ResetPasswordRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

class NewPasswordController extends Controller
{
    public function create(string $token): JsonResponse
    {
        return response()->json([
            'message' => 'Password reset form placeholder',
            'token' => $token,
        ]);
    }

    public function store(ResetPasswordRequest $request): JsonResponse
    {
        Password::reset(
            $request->validated(),
            function ($user) use ($request): void {
                $user->forceFill([
                    'password' => Hash::make($request->string('password')->toString()),
                    'remember_token' => Str::random(60),
                ])->save();
            }
        );

        return response()->json(['message' => 'Password has been reset.']);
    }
}
