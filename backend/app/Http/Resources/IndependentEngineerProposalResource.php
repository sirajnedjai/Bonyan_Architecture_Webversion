<?php

namespace App\Http\Resources;

use App\Models\Quotation;
use App\Services\IndependentEngineerProjectRequestAccess;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Quotation */
class IndependentEngineerProposalResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $access = app(IndependentEngineerProjectRequestAccess::class);
        $projectRequest = $this->projectRequest;
        $project = $projectRequest?->project;

        return [
            'id' => $this->id,
            'status' => $access->effectiveStatus($this->resource),
            'amount' => IndependentEngineerProjectRequestResource::decimal($this->amount),
            'timeline_days' => $this->timeline_days,
            'summary' => $this->summary,
            'methodology' => $this->methodology,
            'valid_until' => $this->valid_until?->toDateString(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'can_edit' => $projectRequest && ! $request->user()->engineerProfile()->whereNotNull('engineering_office_id')->exists() ? $access->canEdit($projectRequest, $this->resource) : false,
            'request' => $projectRequest ? [
                'id' => $projectRequest->id,
                'title' => $projectRequest->title,
                'request_state' => $access->requestState($projectRequest),
            ] : null,
            'project' => $this->status->value === 'accepted' && $project ? ['id' => $project->id, 'title' => $project->title] : null,
        ];
    }
}
