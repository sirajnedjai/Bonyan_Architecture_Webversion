<?php

namespace App\Repositories;

use App\Models\Quotation;
use Illuminate\Database\Eloquent\Collection;

class QuotationRepository
{
    public function forProjectRequest(int $projectRequestId): Collection
    {
        return Quotation::query()
            ->where('project_request_id', $projectRequestId)
            ->with('proposer')
            ->get();
    }
}
