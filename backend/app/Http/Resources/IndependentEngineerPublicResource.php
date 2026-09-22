<?php

namespace App\Http\Resources;

use App\Models\IndependentEngineer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin IndependentEngineer */
class IndependentEngineerPublicResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $average = $this->ratings_avg_score === null ? 0.0 : round((float) $this->ratings_avg_score, 2);

        return [
            'id' => $this->id,
            'name' => $this->user?->name ?? 'Independent Engineer',
            'headline' => $this->headline,
            'bio' => $this->bio,
            'location' => IndependentEngineerProfileResource::locationFor($this->resource),
            'specialization' => $this->category ? [
                'id' => $this->category->id,
                'name' => $this->category->name,
            ] : null,
            'is_verified' => $this->is_verified || $this->verification_status === 'approved',
            'rating' => [
                'average' => $average,
                'count' => (int) ($this->ratings_count ?? 0),
            ],
            'completed_projects_count' => (int) ($this->completed_projects_count ?? 0),
            'years_of_experience' => $this->years_of_experience ?: null,
        ];
    }
}
