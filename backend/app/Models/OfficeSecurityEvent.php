<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OfficeSecurityEvent extends Model
{
    protected $fillable = ['engineering_office_id', 'user_id', 'event_type', 'metadata', 'ip_address', 'user_agent'];

    protected function casts(): array
    {
        return ['metadata' => 'array'];
    }

    public function office(): BelongsTo
    {
        return $this->belongsTo(EngineeringOffice::class, 'engineering_office_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
