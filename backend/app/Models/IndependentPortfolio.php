<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IndependentPortfolio extends Model
{
    protected $fillable = ['independent_engineer_id', 'title', 'description', 'project_type', 'location', 'completed_at', 'is_public'];

    protected function casts(): array
    {
        return ['completed_at' => 'date', 'is_public' => 'boolean'];
    }

    public function engineer(): BelongsTo
    {
        return $this->belongsTo(IndependentEngineer::class, 'independent_engineer_id');
    }
}
