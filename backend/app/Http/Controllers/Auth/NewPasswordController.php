<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ResetPasswordRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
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
        $result = Password::reset(
            $request->validated(),
            function ($user) use ($request): void {
                DB::transaction(function () use ($user, $request): void {
                    $user->forceFill([
                        'password' => Hash::make($request->string('password')->toString()),
                        'remember_token' => Str::random(60),
                    ])->save();
                    DB::table('sessions')->where('user_id', $user->id)->delete();
                    DB::table('account_session_references')->where('user_id', $user->id)->delete();
                });
            }
        );

        if ($result !== Password::PASSWORD_RESET) {
            return response()->json(['message' => 'This reset link is invalid or expired. Request a new link.'], 422);
        }

        return response()->json(['message' => 'Password has been reset.']);
    }
}
