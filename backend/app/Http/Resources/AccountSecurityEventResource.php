<?php

namespace App\Http\Resources;

use App\Models\AccountSecurityEvent;
use App\Support\DeviceLabel;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin AccountSecurityEvent */
class AccountSecurityEventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $details = $this->type === 'other_sessions_revoked'
            ? ['revoked_count' => min((int) data_get($this->metadata, 'revoked_count', 0), 10000)]
            : [];

        return [
            'id' => $this->id,
            'type' => $this->type,
            'occurred_at' => $this->created_at?->utc()->toISOString(),
            'ip_address' => $this->ip_address,
            'device' => DeviceLabel::fromUserAgent($this->user_agent),
            'actor' => $this->user ? ['name' => $this->user->name] : null,
            'details' => $details,
        ];
    }
}
