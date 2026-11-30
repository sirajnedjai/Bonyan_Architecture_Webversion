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
            'public_profile_url' => $this->status === 'active' && $this->user?->is_active && $this->user?->engineerProfile && $this->user->engineerProfile->engineering_office_id === null ? '/independent-engineers/'.$this->id : null,
            'completeness' => app(\App\Services\ProfessionalProfileCompleteness::class)->engineer($this->resource),
            'media' => [
                'photo' => $this->mediaUrl($this->user?->avatar_path, 'photo'),
                'cover' => $this->mediaUrl($this->cover_image_path, 'cover'),
            ],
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

    private function mediaUrl(?string $path, string $slot): ?string
    {
        return \App\Services\ProfileMediaPath::exists($path) ? '/api/profile-media/engineer/'.$this->id.'/'.$slot.'?v='.sha1($path) : null;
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
