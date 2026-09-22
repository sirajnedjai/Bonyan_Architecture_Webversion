<?php

namespace App\Http\Resources;

use App\Models\IndependentEngineer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin IndependentEngineer */
class AdminVerificationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $office = $this->user?->engineerProfile?->engineeringOffice;

        return [
            'id' => $this->id,
            'verification_status' => $this->verification_status,
            'verification_note' => $this->verification_note,
            'engineer' => [
                'name' => $this->user?->name,
                'specialization' => $this->category ? [
                    'id' => $this->category->id,
                    'name' => $this->category->name,
                ] : null,
                'headline' => $this->headline,
                'bio' => $this->bio,
                'location' => IndependentEngineerProfileResource::locationFor($this->resource),
                'years_of_experience' => $this->years_of_experience,
                'availability' => $this->availability,
                'office_affiliation' => $office ? [
                    'id' => $office->id,
                    'name' => $office->name,
                ] : null,
            ],
            // There is no dedicated submitted_at column in the current domain.
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
