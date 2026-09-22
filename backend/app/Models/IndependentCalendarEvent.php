<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IndependentCalendarEvent extends Model
{
    protected $fillable = ['independent_engineer_id', 'project_id', 'title', 'description', 'type', 'starts_at', 'ends_at'];

    protected function casts(): array
    {
        return ['starts_at' => 'datetime', 'ends_at' => 'datetime'];
    }

    public function engineer(): BelongsTo
    {
        return $this->belongsTo(IndependentEngineer::class, 'independent_engineer_id');
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
