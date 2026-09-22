<?php

namespace App\Http\Resources;

use App\Models\Project;
use App\Services\OfficeFinancialService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Project */
class OfficeProjectListResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $contract = $this->resource->relationLoaded('contract') ? $this->contract : null;
        $financial = $contract ? app(OfficeFinancialService::class)->summaryForContract($contract, $this->resource) : null;

        return [
            'id' => $this->id,
            'title' => $this->title,
            'status' => $this->status->value,
            'progress' => (int) $this->progress,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'client' => $this->client ? [
                'id' => $this->client->id,
                'name' => $this->client->user?->name,
            ] : null,
            'category' => $this->category ? [
                'id' => $this->category->id,
                'name' => $this->category->name,
            ] : null,
            'assigned_engineers_count' => (int) ($this->engineers_count ?? 0),
            'contract' => $contract ? [
                'id' => $contract->id,
                'status' => $contract->status->value,
                'total_amount' => $contract->total_amount === null ? null : (string) $contract->total_amount,
            ] : null,
            'financial' => $financial ? [
                'recorded_payments' => $financial['recorded_payments'],
                'outstanding_amount' => $financial['outstanding_amount'],
            ] : null,
        ];
    }
}
