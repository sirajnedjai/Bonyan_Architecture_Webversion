<?php

namespace App\Http\Resources;

use App\Models\IndependentEngineer;
use App\Services\IndependentEngineerAccess;
use App\Services\RatingSummaryService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin IndependentEngineer */
class IndependentEngineerProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $rating = app(RatingSummaryService::class)->forEngineer($this->resource);

        return [
            'account' => [
                'name' => $this->user?->name,
            ],
            'professional' => [
                'headline' => $this->headline,
                'bio' => $this->bio,
                'specialization' => $this->category ? [
                    'id' => $this->category->id,
                    'name' => $this->category->name,
                ] : null,
                'location' => self::locationFor($this->resource),
                'availability' => $this->availability,
                'years_of_experience' => $this->years_of_experience,
            ],
            'verification' => [
                'status' => $this->verification_status,
                'verified' => $this->is_verified || $this->verification_status === 'approved',
                'can_submit_proposals' => app(IndependentEngineerAccess::class)->canSubmitProposals($this->resource),
            ],
            'rating' => [
                'average' => $rating['average_rating'],
                'count' => $rating['ratings_count'],
            ],
        ];
    }

    public static function locationFor(IndependentEngineer $engineer): ?string
    {
        return self::nonBlank($engineer->location)
            ?? self::nonBlank($engineer->city)
            ?? self::nonBlank($engineer->user?->location);
    }

    private static function nonBlank(?string $value): ?string
    {
        $value = trim((string) $value);

        return $value === '' ? null : $value;
    }
}
