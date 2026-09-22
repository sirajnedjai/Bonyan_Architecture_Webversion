<?php

namespace App\Http\Resources;

use App\Models\ProjectRequest;
use App\Services\OfficeProjectRequestAccess;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

/** @mixin ProjectRequest */
class OfficeProjectRequestResource extends JsonResource
{
    public function __construct(ProjectRequest $resource, private readonly bool $detail = false)
    {
        parent::__construct($resource);
    }

    public function toArray(Request $request): array
    {
        $access = app(OfficeProjectRequestAccess::class);
        $proposal = $this->quotations->first();
        $state = $access->requestState($this->resource);
        $outcome = $access->outcome($this->resource, $proposal);
        $won = $outcome === 'won';
        $contract = $won ? $this->project?->contract : null;

        $data = [
            'id' => $this->id,
            'title' => $this->title,
            'description_preview' => Str::limit((string) $this->description, 180),
            'category' => $this->category ? ['id' => $this->category->id, 'name' => $this->category->name] : null,
            'budget' => $this->budget === null ? null : (string) $this->budget,
            'target_execution_date' => $this->target_execution_date?->toDateString(),
            'requested_for_future' => (bool) $this->requested_for_future,
            'created_at' => $this->created_at?->toIso8601String(),
            'request_state' => $state,
            'client' => $this->client?->user ? ['name' => $this->client->user->name] : null,
            'your_proposal' => $this->proposal($proposal, $access),
            'outcome' => $outcome,
            'project' => $won && $this->project ? [
                'id' => $this->project->id,
                'title' => $this->project->title,
                'status' => $this->project->status->value,
            ] : null,
            'contract' => $contract ? [
                'id' => $contract->id,
                'status' => $contract->status->value,
                'total_amount' => (string) $contract->total_amount,
            ] : null,
        ];

        if ($this->detail) {
            $data['description'] = $this->description;
            $data['attachments'] = $this->attachments->map(fn ($attachment) => [
                'id' => $attachment->id,
                'name' => $attachment->original_name,
                'type' => $attachment->mime_type,
                'size' => $attachment->size,
                'created_at' => $attachment->created_at?->toIso8601String(),
            ])->values();
        }

        return $data;
    }

    private function proposal($proposal, OfficeProjectRequestAccess $access): ?array
    {
        if (! $proposal) {
            return null;
        }

        return [
            'id' => $proposal->id,
            'status' => $access->proposalStatus($proposal),
            'amount' => (string) $proposal->amount,
            'timeline_days' => $proposal->timeline_days,
            'valid_until' => $proposal->valid_until?->toDateString(),
            'submitted_at' => $proposal->submitted_at?->toIso8601String(),
        ];
    }
}
