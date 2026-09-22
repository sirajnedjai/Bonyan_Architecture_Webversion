<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class OfficeTeamRole extends Model
{
    protected $fillable = ['engineering_office_id', 'name', 'permissions', 'is_active'];

    protected function casts(): array
    {
        return ['permissions' => 'array', 'is_active' => 'boolean'];
    }

    public function office(): BelongsTo
    {
        return $this->belongsTo(EngineeringOffice::class, 'engineering_office_id');
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'office_team_role_user')->withTimestamps();
    }
}
