<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class IndependentEngineerSetting extends Model
{
    protected $fillable = ['user_id', 'locale', 'timezone', 'date_format', 'notifications'];

    protected function casts(): array
    {
        return ['notifications' => 'array'];
    }
}
