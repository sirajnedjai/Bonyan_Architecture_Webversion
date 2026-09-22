<?php

namespace App\Models;

use Database\Factories\ProjectOfferFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectOffer extends Model
{
    /** @use HasFactory<ProjectOfferFactory> */
    use HasFactory;

    protected $fillable = [
        'project_id',
        'engineer_id',
        'amount',
        'currency',
        'message',
        'status',
        'valid_until',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'valid_until' => 'datetime',
        ];
    }

    protected static function newFactory(): ProjectOfferFactory
    {
        return ProjectOfferFactory::new();
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function engineer(): BelongsTo
    {
        return $this->belongsTo(Engineer::class);
    }
}
