<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\AccountSessionReference;
use App\Services\AccountSessionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthenticatedSessionController extends Controller
{
    public function __construct(private readonly AccountSessionService $accountSessions) {}

    public function create(): JsonResponse
    {
        return response()->json(['message' => 'Login endpoint placeholder']);
    }

    public function store(LoginRequest $request): JsonResponse
    {
        $request->authenticate();

        if ($request->hasSession()) {
            $request->session()->regenerate();
            $this->accountSessions->registerCurrent($request);
        }

        $user = Auth::user();

        return response()->json([
            'success' => true,
            'message' => 'Authenticated.',
            'user' => [
                'id' => (string) $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->value,
                'engineer_workspace' => $user->engineerWorkspace()->value,
            'has_personal_workspace' => $user->role === \App\Enums\UserRole::Engineer && $user->independentEngineer()->exists(),
            ],
        ]);
    }

    public function destroy(Request $request): JsonResponse
    {
        if ($request->hasSession()) {
            AccountSessionReference::query()->where('session_id', $request->session()->getId())->delete();
        }
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Logged out']);
    }
}
