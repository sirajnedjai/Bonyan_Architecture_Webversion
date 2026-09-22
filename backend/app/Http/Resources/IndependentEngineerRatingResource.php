<?php

namespace App\Http\Resources;

use App\Models\Rating;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Rating */ class IndependentEngineerRatingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return ['id' => $this->id, 'score' => $this->score, 'comment' => $this->comment, 'created_at' => $this->created_at?->toIso8601String(), 'client' => $this->user ? ['name' => $this->user->name] : null, 'project' => $this->project ? ['id' => $this->project->id, 'title' => $this->project->title] : null];
    }
}
