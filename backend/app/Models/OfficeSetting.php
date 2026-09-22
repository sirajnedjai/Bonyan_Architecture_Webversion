<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OfficeSetting extends Model
{
    protected $fillable = ['engineering_office_id', 'locale', 'timezone', 'date_format', 'currency', 'notifications', 'privacy'];

    protected function casts(): array
    {
        return ['notifications' => 'array', 'privacy' => 'array'];
    }

    public function office(): BelongsTo
    {
        return $this->belongsTo(EngineeringOffice::class, 'engineering_office_id');
    }
}
