<?php

namespace App\Models;

use App\Traits\InteractsWithAttachments;
use Database\Factories\EngineeringOfficeFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class EngineeringOffice extends Model
{
    /** @use HasFactory<EngineeringOfficeFactory> */
    use HasFactory;

    use InteractsWithAttachments;

    protected $fillable = [
        'user_id',
        'category_id',
        'name',
        'headline',
        'description',
        'slug',
        'tagline',
        'website',
        'phone',
        'city',
        'logo_path',
        'cover_image_path',
        'hq_city',
        'hq_country',
        'rating',
        'projects_count',
        'years_active',
        'satisfaction_rate',
        'verification_status',
        'verification_note',
        'is_verified',
    ];

    protected function casts(): array
    {
        return [
            'rating' => 'decimal:2',
            'satisfaction_rate' => 'decimal:2',
            'is_verified' => 'boolean',
        ];
    }

    protected static function newFactory(): EngineeringOfficeFactory
    {
        return EngineeringOfficeFactory::new();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function officeEngineers(): HasMany
    {
        return $this->hasMany(OfficeEngineer::class);
    }

    public function independentEngineers(): BelongsToMany
    {
        return $this->belongsToMany(IndependentEngineer::class, 'office_engineers')
            ->withPivot(['title', 'joined_at', 'left_at', 'is_primary'])
            ->withTimestamps();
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

    public function specializations(): HasMany
    {
        return $this->hasMany(OfficeSpecialization::class, 'office_id');
    }

    public function engineers(): HasMany
    {
        return $this->hasMany(Engineer::class);
    }

    public function calendarEvents(): HasMany
    {
        return $this->hasMany(OfficeCalendarEvent::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(OfficeDocument::class);
    }

    public function teamRoles(): HasMany
    {
        return $this->hasMany(OfficeTeamRole::class);
    }

    public function setting(): HasOne
    {
        return $this->hasOne(OfficeSetting::class);
    }

    public function securityEvents(): HasMany
    {
        return $this->hasMany(OfficeSecurityEvent::class);
    }
}
