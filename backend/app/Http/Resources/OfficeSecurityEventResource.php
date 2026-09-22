<?php

namespace App\Http\Resources;

use App\Support\DeviceLabel;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OfficeSecurityEventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $details = $this->event_type === 'other_sessions_revoked'
            ? ['sessions_revoked' => min((int) data_get($this->metadata, 'sessions_revoked', 0), 10000)]
            : null;

        return [
            'id' => $this->id,
            'type' => $this->event_type,
            'occurred_at' => $this->created_at?->utc()->toISOString(),
            'ip_address' => $this->ip_address,
            'actor' => $this->user ? ['name' => $this->user->name] : null,
            'device' => DeviceLabel::fromUserAgent($this->user_agent),
            'details' => $details,
        ];
    }
}
