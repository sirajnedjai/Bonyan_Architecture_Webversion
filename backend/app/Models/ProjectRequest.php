<?php

namespace App\Models;

use App\Traits\InteractsWithAttachments;
use Database\Factories\ProjectRequestFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ProjectRequest extends Model
{
    /** @use HasFactory<ProjectRequestFactory> */
    use HasFactory;

    use InteractsWithAttachments;

    protected $fillable = [
        'client_id',
        'target_office_id',
        'submission_key',
        'category_id',
        'title',
        'description',
        'budget',
        'target_execution_date',
        'requested_for_future',
    ];

    protected function casts(): array
    {
        return [
            'target_office_id' => 'integer',
            'budget' => 'decimal:2',
            'target_execution_date' => 'date',
            'requested_for_future' => 'boolean',
        ];
    }

    protected static function newFactory(): ProjectRequestFactory
    {
        return ProjectRequestFactory::new();
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class);
    }

    public function project(): HasOne
    {
        return $this->hasOne(Project::class);
    }

    public function executionRequests(): HasMany
    {
        return $this->hasMany(ExecutionRequest::class);
    }
}
