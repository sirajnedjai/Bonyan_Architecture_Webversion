<?php

namespace App\Models;

use App\Enums\QuotationStatus;
use Database\Factories\QuotationFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class Quotation extends Model
{
    /** @use HasFactory<QuotationFactory> */
    use HasFactory;

    protected $fillable = [
        'project_request_id',
        'proposer_type',
        'proposer_id',
        'amount',
        'timeline_days',
        'summary',
        'methodology',
        'status',
        'valid_until',
        'submitted_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'valid_until' => 'date',
            'submitted_at' => 'datetime',
            'status' => QuotationStatus::class,
        ];
    }

    protected static function newFactory(): QuotationFactory
    {
        return QuotationFactory::new();
    }

    public function projectRequest(): BelongsTo
    {
        return $this->belongsTo(ProjectRequest::class);
    }

    public function proposer(): MorphTo
    {
        return $this->morphTo();
    }

    public function contract(): HasOne
    {
        return $this->hasOne(Contract::class);
    }

    public function engineers(): BelongsToMany
    {
        return $this->belongsToMany(Engineer::class, 'quotation_engineer')->withTimestamps();
    }
}
