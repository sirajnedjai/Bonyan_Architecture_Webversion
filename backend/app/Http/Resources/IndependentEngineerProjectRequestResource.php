<?php

namespace App\Http\Resources;

use App\Models\ProjectRequest;
use App\Services\IndependentEngineerProjectRequestAccess;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ProjectRequest */
class IndependentEngineerProjectRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $access = app(IndependentEngineerProjectRequestAccess::class);
        $proposal = $this->quotations->first();

        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'category' => $this->category ? ['id' => $this->category->id, 'name' => $this->category->name] : null,
            'client' => $this->client?->user ? ['name' => $this->client->user->name] : null,
            'budget' => $this->budget === null ? null : self::decimal($this->budget),
            'target_execution_date' => $this->target_execution_date?->toDateString(),
            'created_at' => $this->created_at?->toIso8601String(),
            'request_state' => $access->requestState($this->resource),
            'your_proposal' => $proposal ? [
                'id' => $proposal->id,
                'status' => $access->effectiveStatus($proposal),
                'can_edit' => ! $request->user()->engineerProfile()->whereNotNull('engineering_office_id')->exists() && $access->canEdit($this->resource, $proposal),
            ] : null,
        ];
    }

    public static function decimal(mixed $value): string
    {
        $decimal = trim((string) ($value ?? '0'));
        if (! str_contains($decimal, '.')) {
            return $decimal.'.00';
        }
        [$whole, $fraction] = explode('.', $decimal, 2);

        return ($whole === '' ? '0' : $whole).'.'.str_pad(substr($fraction, 0, 2), 2, '0');
    }
}
