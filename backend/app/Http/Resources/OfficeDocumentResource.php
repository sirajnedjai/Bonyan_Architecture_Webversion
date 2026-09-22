<?php

namespace App\Http\Resources;

use App\Models\OfficeDocument;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin OfficeDocument */
class OfficeDocumentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->original_name,
            'category' => $this->category,
            'mime_type' => $this->mime_type,
            'size' => (int) $this->size,
            'archived' => $this->archived_at !== null,
            'archived_at' => $this->archived_at?->utc()->toIso8601String(),
            'uploaded_at' => $this->created_at?->utc()->toIso8601String(),
            'project' => $this->resource->relationLoaded('project') && $this->project ? [
                'id' => $this->project->id,
                'title' => $this->project->title,
            ] : null,
            'uploader' => $this->resource->relationLoaded('uploader') && $this->uploader ? [
                'name' => $this->uploader->name,
            ] : null,
        ];
    }
}
