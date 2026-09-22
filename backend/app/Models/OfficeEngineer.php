<?php

namespace App\Models;

use Database\Factories\OfficeEngineerFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OfficeEngineer extends Model
{
    /** @use HasFactory<OfficeEngineerFactory> */
    use HasFactory;

    protected $fillable = [
        'engineering_office_id',
        'independent_engineer_id',
        'title',
        'joined_at',
        'left_at',
        'is_primary',
    ];

    protected function casts(): array
    {
        return [
            'joined_at' => 'date',
            'left_at' => 'date',
            'is_primary' => 'boolean',
        ];
    }

    protected static function newFactory(): OfficeEngineerFactory
    {
        return OfficeEngineerFactory::new();
    }

    public function engineeringOffice(): BelongsTo
    {
        return $this->belongsTo(EngineeringOffice::class);
    }

    public function independentEngineer(): BelongsTo
    {
        return $this->belongsTo(IndependentEngineer::class);
    }
}
