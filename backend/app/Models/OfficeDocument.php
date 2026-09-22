<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OfficeDocument extends Model
{
    protected $hidden = ['path', 'disk'];

    protected $fillable = ['engineering_office_id', 'project_id', 'uploaded_by', 'category', 'disk', 'path', 'original_name', 'mime_type', 'size', 'archived_at'];

    protected function casts(): array
    {
        return ['archived_at' => 'datetime'];
    }

    public function office(): BelongsTo
    {
        return $this->belongsTo(EngineeringOffice::class, 'engineering_office_id');
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
