<?php

namespace App\Services;

use App\Models\AccountSessionReference;
use App\Models\User;
use App\Support\DeviceLabel;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AccountSessionService
{
    public function registerCurrent(Request $request): AccountSessionReference
    {
        $user = $request->user();
        $sessionId = $request->session()->getId();

        return AccountSessionReference::query()->firstOrCreate(
            ['session_id' => $sessionId],
            ['public_id' => (string) Str::uuid(), 'user_id' => $user->id],
        );
    }

    public function regenerateCurrent(Request $request): AccountSessionReference
    {
        $user = $request->user();
        $oldSessionId = $request->session()->getId();
        $reference = AccountSessionReference::query()
            ->where('session_id', $oldSessionId)
            ->where('user_id', $user->id)
            ->first();

        $request->session()->regenerate();
        $newSessionId = $request->session()->getId();
        DB::table('sessions')->where('id', $oldSessionId)->delete();

        if ($reference) {
            $reference->update(['session_id' => $newSessionId]);

            return $reference->fresh();
        }

        return AccountSessionReference::query()->create([
            'public_id' => (string) Str::uuid(),
            'session_id' => $newSessionId,
            'user_id' => $user->id,
        ]);
    }

    /** @return array<int, array<string, mixed>> */
    public function sessionsFor(Request $request): array
    {
        $current = $this->registerCurrent($request);
        $records = DB::table('account_session_references as account_refs')
            ->join('sessions', 'sessions.id', '=', 'account_refs.session_id')
            ->where('account_refs.user_id', $request->user()->id)
            ->orderByRaw('case when account_refs.public_id = ? then 0 else 1 end', [$current->public_id])
            ->orderByDesc('sessions.last_activity')
            ->get(['account_refs.public_id', 'sessions.ip_address', 'sessions.user_agent', 'sessions.last_activity']);

        return $records->map(fn ($session) => [
            'id' => $session->public_id,
            'current' => hash_equals($current->public_id, $session->public_id),
            'ip_address' => $session->ip_address,
            'user_agent' => Str::limit((string) $session->user_agent, 512, ''),
            'last_activity_at' => Carbon::createFromTimestampUTC((int) $session->last_activity)->toISOString(),
            'device' => DeviceLabel::fromUserAgent($session->user_agent),
        ])->all();
    }

    public function revokeOther(User $user, string $publicId, string $currentSessionId): bool
    {
        $reference = AccountSessionReference::query()
            ->where('public_id', $publicId)
            ->where('user_id', $user->id)
            ->first();

        if (! $reference) {
            abort(404);
        }
        if (hash_equals($currentSessionId, $reference->session_id)) {
            abort(422, 'Use the normal logout action to sign out of this device.');
        }

        return DB::transaction(function () use ($reference): bool {
            DB::table('sessions')->where('id', $reference->session_id)->delete();

            return (bool) $reference->delete();
        });
    }

    public function revokeAllOther(User $user, string $currentSessionId): int
    {
        return DB::transaction(function () use ($user, $currentSessionId): int {
            $sessionIds = DB::table('sessions')->where('user_id', $user->id)->where('id', '!=', $currentSessionId)->pluck('id');
            $count = $sessionIds->count();
            DB::table('sessions')->whereIn('id', $sessionIds)->delete();
            AccountSessionReference::query()->where('user_id', $user->id)->where('session_id', '!=', $currentSessionId)->delete();

            return $count;
        });
    }
}
