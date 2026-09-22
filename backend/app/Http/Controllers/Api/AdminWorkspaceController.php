<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\IndependentEngineer;
use App\Models\User;
use App\Rules\StrongPassword;
use App\Services\AccountSessionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AdminWorkspaceController extends Controller
{
    public function __construct(private readonly AccountSessionService $accountSessions) {}

    public function dashboard(): JsonResponse
    {
        return response()->json([
            'pending_verifications' => IndependentEngineer::query()->where('verification_status', 'submitted')->count() + \App\Models\EngineeringOffice::query()->where('verification_status', 'submitted')->count(),
            'clients' => User::query()->where('role', UserRole::Client)->count(),
            'offices' => User::query()->where('role', UserRole::Office)->count(),
            'engineers' => User::query()->where('role', UserRole::Engineer)->count(),
        ]);
    }

    public function profile(Request $request): JsonResponse
    {
        return response()->json(['profile' => $this->profileDto($request->user())]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:255', 'not_regex:/^\s*$/'],
            'phone' => ['nullable', 'string', 'max:50'],
        ]);
        $request->user()->update($data);

        return $this->profile($request);
    }

    public function security(Request $request): JsonResponse
    {
        return response()->json(['sessions' => $this->accountSessions->sessionsFor($request)]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', new StrongPassword],
        ]);
        $user = $request->user();
        $revoked = DB::transaction(function () use ($data, $request, $user): int {
            $user->update(['password' => Hash::make($data['password'])]);

            return $this->accountSessions->revokeAllOther($user, $request->session()->getId());
        });

        return response()->json(['message' => 'Password updated.', 'other_sessions_revoked' => $revoked]);
    }

    /** @return array{name: string, email: string, phone: ?string} */
    private function profileDto(User $user): array
    {
        return ['name' => $user->name, 'email' => $user->email, 'phone' => $user->phone];
    }
}
