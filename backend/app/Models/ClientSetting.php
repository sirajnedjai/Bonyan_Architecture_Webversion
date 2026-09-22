<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClientSetting extends Model
{
    protected $fillable = ['client_id', 'locale', 'timezone', 'date_format', 'notifications', 'privacy'];

    protected function casts(): array
    {
        return ['notifications' => 'array', 'privacy' => 'array'];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }
}
