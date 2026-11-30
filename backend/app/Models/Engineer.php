<?php

namespace App\Models;

use Database\Factories\EngineerFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Engineer extends Model
{
    /** @use HasFactory<EngineerFactory> */
    use HasFactory;

    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'engineering_office_id',
        'full_name',
        'slug',
        'specialization',
        'bio',
        'years_of_experience',
        'hourly_rate',
        'is_available',
        'phone',
        'city',
        'country',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'hourly_rate' => 'decimal:2',
            'is_available' => 'boolean',
            'membership_policy_acknowledged_at' => 'datetime',
        ];
    }

    protected static function newFactory(): EngineerFactory
    {
        return EngineerFactory::new();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function engineeringOffice(): BelongsTo
    {
        return $this->belongsTo(EngineeringOffice::class);
    }

    public function projectOffers(): HasMany
    {
        return $this->hasMany(ProjectOffer::class);
    }

    public function projects(): BelongsToMany
    {
        return $this->belongsToMany(Project::class, 'project_engineers')->withPivot('assignment_role')->withTimestamps();
    }

    public function assignedTasks(): HasMany
    {
        return $this->hasMany(ProjectTask::class, 'assigned_engineer_id');
    }
}
