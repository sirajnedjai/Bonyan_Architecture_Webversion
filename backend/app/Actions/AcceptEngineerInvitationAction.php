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
    public const POLICY_VERSION = '2026-11-26';
    /**
     * @return array{invitation: EngineerInvitation, user: User, engineer: Engineer}
     */
    public function execute(string $rawToken, string $password = '', ?Authenticatable $authenticatedUser = null, bool $policyAcknowledged = false): array
    {
        return $this->accept($rawToken, null, $password, $authenticatedUser, $policyAcknowledged);
    }

    public function executeForUser(int $id, User $user, bool $policyAcknowledged): array
    {
        return $this->accept('', $id, '', $user, $policyAcknowledged);
    }

    private function accept(string $rawToken, ?int $invitationId, string $password, ?Authenticatable $authenticatedUser, bool $policyAcknowledged): array
    {
        try {
            return DB::transaction(function () use ($rawToken, $invitationId, $password, $authenticatedUser, $policyAcknowledged): array {
                $invitation = EngineerInvitation::query()
                    ->when($invitationId !== null, fn ($query) => $query->whereKey($invitationId), fn ($query) => $query->where('token_hash', hash('sha256', $rawToken)))
                    ->lockForUpdate()
                    ->first();

                if (! $invitation) {
                    abort(404, 'Invitation not found.');
                }

                if ($invitationId !== null) {
                    abort_unless($authenticatedUser instanceof User && $authenticatedUser->role === UserRole::Engineer && $invitation->invited_user_id === $authenticatedUser->id, 404);
                }
                $this->ensureAcceptable($invitation);

                $existing = User::query()->when($invitation->invited_user_id !== null, fn ($query) => $query->whereKey($invitation->invited_user_id), fn ($query) => $query->where('email', $invitation->email))->lockForUpdate()->first();
                if ($existing) {
                    if (!$authenticatedUser) {
                        abort($existing->role === UserRole::Engineer ? 401 : 409, $existing->role === UserRole::Engineer ? 'Please sign in with the invited BONYAN account.' : 'An account already exists for this invitation email.');
                    }
                    abort_unless($authenticatedUser->getAuthIdentifier() === $existing->id, 401, 'This invitation belongs to another BONYAN account.');
                    abort_unless($existing->role === UserRole::Engineer, 422, 'This account cannot be invited as an engineer.');
                    abort_unless($existing->is_active, 403, 'This account is inactive.');
                    if ($existing->independentEngineer()->exists() && ! $policyAcknowledged) {
                        throw \Illuminate\Validation\ValidationException::withMessages(['policy_acknowledged' => 'Please acknowledge the membership conditions.']);
                    }
                    $profiles = Engineer::withTrashed()->where('user_id', $existing->id)->lockForUpdate()->get();
                    abort_if($profiles->count() > 1 || $profiles->first()?->trashed(), 409, 'This engineer profile requires administrative review.');
                    $engineer = $profiles->first();
                    if (! $engineer) {
                        abort_unless($existing->independentEngineer()->exists(), 409, 'This engineer profile requires administrative review.');
                        $engineer = $existing->engineerProfile()->create(['full_name' => $existing->name]);
                    }
                    abort_if($engineer->engineering_office_id !== null, 409, 'You are already affiliated with an engineering office.');
                    $acceptedAt = now();
                    $independent = $existing->independentEngineer()->exists();
                    $engineer->forceFill(['engineering_office_id' => $invitation->engineering_office_id, 'membership_policy_acknowledged_at' => $independent ? $acceptedAt : null, 'membership_policy_version' => $independent ? self::POLICY_VERSION : null])->save();
                    $invitation->forceFill(['status' => 'accepted', 'accepted_at' => $acceptedAt, 'policy_acknowledged_by' => $independent ? $existing->id : null, 'policy_acknowledged_at' => $independent ? $acceptedAt : null, 'policy_version' => $independent ? self::POLICY_VERSION : null])->save();
                    app(\App\Services\EngineerInvitationNotifications::class)->response($invitation, $existing, true);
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

                app(\App\Services\EngineerInvitationNotifications::class)->response($invitation, $user, true);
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
