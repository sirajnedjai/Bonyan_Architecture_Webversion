<?php

namespace App\Services;

use App\Models\IndependentEngineer;

class RatingSummaryService
{
    /** @return array{average_rating: float, ratings_count: int} */
    public function forEngineer(IndependentEngineer $engineer): array
    {
        $ratings = $engineer->ratings();

        return ['average_rating' => round((float) ((clone $ratings)->avg('score') ?? 0), 2), 'ratings_count' => (clone $ratings)->count()];
    }
}
