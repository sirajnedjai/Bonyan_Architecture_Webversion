<?php

namespace App\Http\Controllers\Api;

use App\Actions\AcceptEngineerInvitationAction;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\EngineerInvitation;
use App\Services\EngineerInvitationNotifications;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReceivedEngineerInvitationController extends Controller
{
    public function __construct(private AcceptEngineerInvitationAction $accept, private EngineerInvitationNotifications $notifications) {}

    private function owned(Request $request, int $id, bool $lock = false): EngineerInvitation
    {
        $query = EngineerInvitation::with('office')->whereKey($id)->where('invited_user_id', $request->user()->id);
        if ($lock) $query->lockForUpdate();
        abort_unless($request->user()->role === UserRole::Engineer && $request->user()->is_active, 404);
        return $query->firstOrFail();
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $invitation = $this->owned($request, $id);
        $this->accept->ensureAcceptable($invitation);
        return response()->json(['invitation' => ['name' => $invitation->name, 'email' => $invitation->email, 'specialization' => $invitation->specialization, 'phone' => $invitation->phone, 'office_name' => $invitation->office->name, 'expires_at' => $invitation->expires_at, 'requires_account_setup' => false, 'requires_authentication' => true, 'can_accept_as_current_user' => true, 'requires_policy_acknowledgement' => $request->user()->independentEngineer()->exists()]]);
    }

    public function accept(Request $request, int $id): JsonResponse
    {
        $request->validate(['policy_acknowledged' => ['sometimes', 'boolean']]);
        $this->owned($request, $id);
        $this->accept->executeForUser($id, $request->user(), $request->boolean('policy_acknowledged'));
        return response()->json(['message' => 'Invitation accepted.'], 201);
    }

    public function decline(Request $request, int $id): JsonResponse
    {
        DB::transaction(function () use ($request, $id) {
            $invitation = $this->owned($request, $id, true);
            $this->accept->ensureAcceptable($invitation);
            $invitation->forceFill(['status' => 'declined'])->save();
            $this->notifications->response($invitation, $request->user(), false);
        });
        return response()->json(['message' => 'Invitation declined.']);
    }
}
