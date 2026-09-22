<?php

namespace App\Models;

use Database\Factories\ExecutionRequestFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExecutionRequest extends Model
{
    /** @use HasFactory<ExecutionRequestFactory> */
    use HasFactory;

    protected $fillable = [
        'project_request_id',
        'client_id',
        'category_id',
        'preferred_date',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'preferred_date' => 'date',
        ];
    }

    protected static function newFactory(): ExecutionRequestFactory
    {
        return ExecutionRequestFactory::new();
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
}
