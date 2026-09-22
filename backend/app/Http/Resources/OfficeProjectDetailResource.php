<?php

namespace App\Http\Resources;

use App\Models\Project;
use App\Services\OfficeFinancialService;
use App\Services\ProjectLifecycleService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Project */
class OfficeProjectDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $contract = $this->resource->relationLoaded('contract') ? $this->contract : null;
        $quotation = $contract?->quotation;
        $financial = $contract ? app(OfficeFinancialService::class)->summaryForContract($contract, $this->resource) : null;

        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'status' => $this->status->value,
            'allowed_transitions' => app(ProjectLifecycleService::class)->allowedTransitionValues($this->status),
            'progress' => (int) $this->progress,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'category' => $this->category ? ['id' => $this->category->id, 'name' => $this->category->name] : null,
            'client' => $this->client ? [
                'id' => $this->client->id,
                'name' => $this->client->user?->name,
                'email' => $this->client->user?->email,
                'phone' => $this->client->user?->phone ?? $this->client->phone,
            ] : null,
            'project_request' => $this->projectRequest ? [
                'id' => $this->projectRequest->id,
                'title' => $this->projectRequest->title,
                'description' => $this->projectRequest->description,
                'target_execution_date' => $this->projectRequest->target_execution_date?->toIso8601String(),
            ] : null,
            'accepted_quotation' => $quotation ? [
                'id' => $quotation->id,
                'amount' => (string) $quotation->amount,
                'timeline_days' => $quotation->timeline_days,
                'summary' => $quotation->summary,
                'methodology' => $quotation->methodology,
                'submitted_at' => $quotation->submitted_at?->toIso8601String(),
                'status' => $quotation->status->value,
            ] : null,
            'contract' => $contract ? [
                'id' => $contract->id,
                'status' => $contract->status->value,
                'signed_at' => $contract->signed_at?->toIso8601String(),
                'total_amount' => $contract->total_amount === null ? null : (string) $contract->total_amount,
                'financial' => $financial,
            ] : null,
            'assignments' => ($this->resource->relationLoaded('engineers') ? $this->engineers : collect())->map(fn ($engineer) => [
                'engineer_id' => $engineer->id,
                'name' => $engineer->full_name,
                'specialization' => $engineer->specialization,
                'assignment_role' => $engineer->pivot->assignment_role,
                'assigned_at' => $engineer->pivot->created_at?->toIso8601String(),
                'is_available' => (bool) $engineer->is_available,
            ])->values(),
            'documents' => [
                'count' => (int) ($this->documents_count ?? 0),
                'latest' => ($this->resource->relationLoaded('documents') ? $this->documents : collect())->map(fn ($document) => [
                    'id' => $document->id,
                    'name' => $document->original_name,
                    'category' => $document->category,
                    'uploaded_at' => $document->created_at?->toIso8601String(),
                ])->values(),
            ],
            'calendar' => [
                'count' => (int) ($this->calendar_events_count ?? 0),
                'upcoming' => ($this->resource->relationLoaded('calendarEvents') ? $this->calendarEvents : collect())->map(fn ($event) => [
                    'id' => $event->id,
                    'title' => $event->title,
                    'type' => $event->type,
                    'starts_at' => $event->starts_at?->toIso8601String(),
                    'ends_at' => $event->ends_at?->toIso8601String(),
                ])->values(),
            ],
            'work_summary' => [
                'tasks_total' => (int) ($this->tasks_count ?? 0),
                'tasks_completed' => (int) ($this->completed_tasks_count ?? 0),
                'milestones_total' => (int) ($this->milestones_count ?? 0),
                'milestones_completed' => (int) ($this->completed_milestones_count ?? 0),
            ],
        ];
    }
}
