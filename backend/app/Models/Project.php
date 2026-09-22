<?php

namespace App\Models;

use App\Enums\ProjectStatus;
use App\Traits\InteractsWithAttachments;
use Database\Factories\ProjectFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Project extends Model
{
    /** @use HasFactory<ProjectFactory> */
    use HasFactory;

    use InteractsWithAttachments;

    protected $fillable = [
        'project_request_id',
        'client_id',
        'category_id',
        'title',
        'description',
        'status',
        'starts_at',
        'ends_at',
        'progress',
    ];

    protected function casts(): array
    {
        return [
            'status' => ProjectStatus::class,
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    protected static function newFactory(): ProjectFactory
    {
        return ProjectFactory::new();
    }

    public function projectRequest(): BelongsTo
    {
        return $this->belongsTo(ProjectRequest::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function contract(): HasOne
    {
        return $this->hasOne(Contract::class);
    }

    public function offers(): HasMany
    {
        return $this->hasMany(ProjectOffer::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    public function engineers(): BelongsToMany
    {
        return $this->belongsToMany(Engineer::class, 'project_engineers')->withPivot('assignment_role')->withTimestamps();
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(ProjectTask::class);
    }

    public function milestones(): HasMany
    {
        return $this->hasMany(ProjectMilestone::class);
    }

    public function activities(): HasMany
    {
        return $this->hasMany(ProjectActivity::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(OfficeDocument::class);
    }

    public function calendarEvents(): HasMany
    {
        return $this->hasMany(OfficeCalendarEvent::class);
    }

    public function userCanAccess(User $user): bool
    {
        return $this->client?->user_id === $user->id;
    }
}
