<?php

namespace App\Http\Resources;

use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Client */
class ClientProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'account' => [
                'name' => $this->user?->name,
                'email' => $this->user?->email,
                'phone' => $this->user?->phone,
                'location' => $this->user?->location,
                'member_since' => $this->user?->created_at?->toIso8601String(),
            ],
            'organization' => [
                'company_name' => $this->company_name,
                'address' => $this->address,
            ],
        ];
    }
}
