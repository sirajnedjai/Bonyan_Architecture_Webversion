<?php

namespace App\Http\Resources;

use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

/** @mixin Client */
class IndependentEngineerClientResource extends JsonResource
{
    public function __construct(Client $resource, private readonly bool $withSummary = true)
    {
        parent::__construct($resource);
    }

    public function toArray(Request $request): array
    {
        $client = [
            'id' => $this->id,
            'name' => $this->user?->name,
            'company_name' => $this->company_name,
            'location' => $this->user?->location,
        ];

        return $this->withSummary ? [...$client, ...[
            'projects_count' => (int) ($this->projects_count ?? 0),
            'active_projects_count' => (int) ($this->active_projects_count ?? 0),
            'completed_projects_count' => (int) ($this->completed_projects_count ?? 0),
            'last_project_activity_at' => $this->last_project_activity_at ? Carbon::parse($this->last_project_activity_at)->toIso8601String() : null,
        ]] : $client;
    }
}
