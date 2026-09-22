<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EngineerSetting extends Model
{
    protected $fillable = ['user_id', 'locale', 'timezone', 'date_format', 'notifications', 'display'];

    protected function casts(): array
    {
        return ['notifications' => 'array', 'display' => 'array'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
