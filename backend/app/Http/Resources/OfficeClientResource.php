<?php

namespace App\Http\Resources;

use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

/** @mixin Client */
class OfficeClientResource extends JsonResource
{
    /** @param array{contracted_value: string, recorded_payments: string, outstanding_amount: string} $financial */
    public function __construct(Client $resource, private readonly array $financial)
    {
        parent::__construct($resource);
    }

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->user?->name,
            'email' => $this->user?->email,
            'phone' => $this->user?->phone ?? $this->phone,
            'company_name' => $this->company_name,
            'location' => $this->user?->location,
            'projects_count' => (int) ($this->projects_count ?? 0),
            'active_projects_count' => (int) ($this->active_projects_count ?? 0),
            'completed_projects_count' => (int) ($this->completed_projects_count ?? 0),
            'financial' => $this->financial,
            'last_project_activity_at' => $this->last_project_activity_at ? Carbon::parse($this->last_project_activity_at)->toIso8601String() : null,
        ];
    }
}
