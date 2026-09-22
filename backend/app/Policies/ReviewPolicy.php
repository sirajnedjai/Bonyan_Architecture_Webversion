<?php

namespace App\Policies;

use App\Models\Review;
use App\Models\User;

class ReviewPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        return $user->exists;
    }

    public function delete(User $user, Review $review): bool
    {
        return $review->author_id === $user->id;
    }
}
