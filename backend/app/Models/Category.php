<?php

namespace App\Models;

use Database\Factories\CategoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    /** @use HasFactory<CategoryFactory> */
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'description',
    ];

    protected static function newFactory(): CategoryFactory
    {
        return CategoryFactory::new();
    }

    public function engineeringOffices(): HasMany
    {
        return $this->hasMany(EngineeringOffice::class);
    }

    public function independentEngineers(): HasMany
    {
        return $this->hasMany(IndependentEngineer::class);
    }

    public function projectRequests(): HasMany
    {
        return $this->hasMany(ProjectRequest::class);
    }

    public function projects(): HasMany
    {
        return $this->hasMany(Project::class);
    }

    public function executionRequests(): HasMany
    {
        return $this->hasMany(ExecutionRequest::class);
    }
}
