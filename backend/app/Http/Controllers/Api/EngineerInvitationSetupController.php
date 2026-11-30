<?php

namespace App\Http\Controllers\Api;

use App\Actions\AcceptEngineerInvitationAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\EngineerInvitations\AcceptEngineerInvitationRequest;
use App\Models\EngineerInvitation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EngineerInvitationSetupController extends Controller
{
    public function __construct(private readonly AcceptEngineerInvitationAction $acceptInvitation) {}

    public function show(Request $request, string $token): JsonResponse
    {
        $invitation = $this->invitationForToken($token);
        $this->acceptInvitation->ensureAcceptable($invitation);

        $account = User::query()->when($invitation->invited_user_id !== null, fn ($query) => $query->whereKey($invitation->invited_user_id), fn ($query) => $query->where('email', $invitation->email))->first();
        return response()->json([
            'invitation' => [
                'name' => $invitation->name,
                'email' => $invitation->email,
                'specialization' => $invitation->specialization,
                'phone' => $invitation->phone,
                'office_name' => $invitation->office->name,
                'expires_at' => $invitation->expires_at,
                'requires_policy_acknowledgement' => $account?->independentEngineer()->exists() ?? false,
                'requires_account_setup' => ! $account,
                'requires_authentication' => (bool) $account,
                'can_accept_as_current_user' => $request->user() ? $account && $request->user()->id === $account->id : false,
            ],
        ]);
    }

    public function accept(AcceptEngineerInvitationRequest $request, string $token): JsonResponse
    {
        $result = $this->acceptInvitation->execute($token, $request->string('password')->toString(), $request->user(), $request->boolean('policy_acknowledged'));

        return response()->json([
            'message' => 'Your engineer account has been created. You can now log in.',
            'user' => [
                'id' => (string) $result['user']->id,
                'name' => $result['user']->name,
                'email' => $result['user']->email,
                'role' => $result['user']->role->value,
            ],
            'engineer' => [
                'id' => $result['engineer']->id,
                'full_name' => $result['engineer']->full_name,
                'specialization' => $result['engineer']->specialization,
                'workspace' => 'office',
            ],
        ], 201);
    }

    private function invitationForToken(string $token): EngineerInvitation
    {
        $invitation = EngineerInvitation::query()
            ->with('office:id,name')
            ->where('token_hash', hash('sha256', $token))
            ->first();

        abort_unless($invitation, 404, 'Invitation not found.');

        return $invitation;
    }
}
