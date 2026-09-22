<?php

namespace App\Http\Resources;

use App\Models\Project;
use App\Services\ProjectLifecycleService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Project */
class IndependentEngineerProjectDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $contract = $this->contract;
        $proposal = $contract?->quotation;

        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'status' => $this->status->value,
            'progress' => (int) $this->progress,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'allowed_transitions' => app(ProjectLifecycleService::class)->allowedTransitionValues($this->status),
            'client' => $this->client ? ['id' => $this->client->id, 'name' => $this->client->user?->name] : null,
            'category' => $this->category ? ['id' => $this->category->id, 'name' => $this->category->name] : null,
            'request' => $this->projectRequest ? ['id' => $this->projectRequest->id, 'title' => $this->projectRequest->title] : null,
            'proposal' => $proposal ? [
                'id' => $proposal->id,
                'status' => $proposal->status->value,
                'amount' => IndependentEngineerProjectRequestResource::decimal($proposal->amount),
                'timeline_days' => $proposal->timeline_days,
                'valid_until' => $proposal->valid_until?->toDateString(),
            ] : null,
            'contract' => $contract ? [
                'id' => $contract->id,
                'status' => $contract->status->value,
                'total_amount' => IndependentEngineerProjectRequestResource::decimal($contract->total_amount),
            ] : null,
        ];
    }
}
