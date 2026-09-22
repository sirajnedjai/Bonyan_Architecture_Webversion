<?php

namespace App\Http\Resources;

use App\Models\EngineeringOffice;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin EngineeringOffice */
class AdminOfficeVerificationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'verification_status' => $this->verification_status,
            'verification_note' => $this->verification_note,
            'office' => [
                'name' => $this->name,
                'headline' => $this->headline,
                'description' => $this->description,
                'location' => $this->hq_city ?? $this->city,
                'phone' => $this->phone,
                'website' => $this->website,
                'category' => $this->category ? ['id' => $this->category->id, 'name' => $this->category->name] : null,
                'specializations' => $this->specializations->pluck('label')->values(),
            ],
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
