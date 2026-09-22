<?php

namespace App\Models;

use App\Traits\InteractsWithAttachments;
use Database\Factories\IndependentEngineerFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class IndependentEngineer extends Model
{
    /** @use HasFactory<IndependentEngineerFactory> */
    use HasFactory;

    use InteractsWithAttachments;

    protected $fillable = [
        'user_id',
        'category_id',
        'headline',
        'bio',
        'years_of_experience',
        'hourly_rate',
        'city',
        'is_verified',
        'status', 'verification_status', 'verification_note', 'availability', 'phone', 'location',
    ];

    protected function casts(): array
    {
        return [
            'is_verified' => 'boolean',
            'hourly_rate' => 'decimal:2',
        ];
    }

    protected static function newFactory(): IndependentEngineerFactory
    {
        return IndependentEngineerFactory::new();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function officeAssignments(): HasMany
    {
        return $this->hasMany(OfficeEngineer::class);
    }

    public function quotations(): MorphMany
    {
        return $this->morphMany(Quotation::class, 'proposer');
    }

    public function reviews(): MorphMany
    {
        return $this->morphMany(Review::class, 'reviewable');
    }

    public function ratings(): MorphMany
    {
        return $this->morphMany(Rating::class, 'rateable');
    }

    public function portfolios(): HasMany
    {
        return $this->hasMany(IndependentPortfolio::class);
    }

    public function calendarEvents(): HasMany
    {
        return $this->hasMany(IndependentCalendarEvent::class);
    }
}
