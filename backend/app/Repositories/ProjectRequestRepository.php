<?php

namespace App\Repositories;

use App\Models\ProjectRequest;
use Illuminate\Database\Eloquent\Collection;

class ProjectRequestRepository
{
    public function latestForClient(int $clientId): Collection
    {
        return ProjectRequest::query()
            ->where('client_id', $clientId)
            ->latest()
            ->get();
    }
}
