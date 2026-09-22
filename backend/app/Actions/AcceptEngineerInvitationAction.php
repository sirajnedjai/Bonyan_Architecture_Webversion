<?php

namespace App\Actions;

use App\Enums\UserRole;
use App\Models\Engineer;
use App\Models\EngineerInvitation;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Contracts\Auth\Authenticatable;

class AcceptEngineerInvitationAction
{
    /**
     * @return array{invitation: EngineerInvitation, user: User, engineer: Engineer}
     */
    public function execute(string $rawToken, string $password = '', ?Authenticatable $authenticatedUser = null): array
    {
        try {
            return DB::transaction(function () use ($rawToken, $password, $authenticatedUser): array {
                $invitation = EngineerInvitation::query()
                    ->where('token_hash', hash('sha256', $rawToken))
                    ->lockForUpdate()
                    ->first();

                if (! $invitation) {
                    abort(404, 'Invitation not found.');
                }

                $this->ensureAcceptable($invitation);

                $existing = User::query()->where('email', $invitation->email)->first();
                if ($existing) {
                    if (!$authenticatedUser) {
                        abort($existing->role === UserRole::Engineer ? 401 : 409, $existing->role === UserRole::Engineer ? 'Please sign in with the invited BONYAN account.' : 'An account already exists for this invitation email.');
                    }
                    abort_unless($authenticatedUser->getAuthIdentifier() === $existing->id, 401, 'This invitation belongs to another BONYAN account.');
                    abort_unless($existing->role === UserRole::Engineer, 422, 'This account cannot be invited as an engineer.');
                    $engineer = Engineer::query()->where('user_id', $existing->id)->lockForUpdate()->firstOrFail();
                    abort_if($engineer->engineering_office_id !== null, 409, 'You are already affiliated with an engineering office.');
                    $engineer->forceFill(['engineering_office_id' => $invitation->engineering_office_id])->save();
                    $invitation->forceFill(['status' => 'accepted', 'accepted_at' => now()])->save();
                    return ['invitation' => $invitation, 'user' => $existing, 'engineer' => $engineer];
                }

                $user = User::query()->create([
                    'name' => $invitation->name,
                    'email' => $invitation->email,
                    'password' => Hash::make($password),
                    'role' => UserRole::Engineer,
                ]);

                $engineer = Engineer::query()->create([
                    'user_id' => $user->id,
                    'engineering_office_id' => $invitation->engineering_office_id,
                    'full_name' => $invitation->name,
                    'specialization' => $invitation->specialization,
                    'phone' => $invitation->phone,
                    'status' => 'active',
                ]);

                $invitation->forceFill([
                    'status' => 'accepted',
                    'accepted_at' => now(),
                ])->save();

                return compact('invitation', 'user', 'engineer');
            });
        } catch (UniqueConstraintViolationException) {
            abort(409, 'An account already exists for this invitation email.');
        }
    }

    public function ensureAcceptable(EngineerInvitation $invitation): void
    {
        if ($invitation->status === 'accepted') {
            abort(409, 'This invitation has already been accepted.');
        }

        if ($invitation->status !== 'pending' || $invitation->expires_at->isPast()) {
            abort(410, 'This invitation is no longer valid.');
        }
    }
}
