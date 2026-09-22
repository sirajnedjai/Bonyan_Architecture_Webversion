<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Quotation;
use App\Models\User;

class QuotationPolicy
{
    public function view(User $user, Quotation $quotation): bool
    {
        return $user->role === UserRole::Admin || $quotation->projectRequest?->client?->user_id === $user->id;
    }

    public function create(User $user): bool
    {
        return in_array($user->role, [UserRole::Office, UserRole::Engineer, UserRole::Admin], true);
    }
}
