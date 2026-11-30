<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EngineerInvitation extends Model
{
    /** Public invitation fields only. Lifecycle and ownership fields are server-controlled. */
    protected $fillable = ['name', 'email', 'specialization', 'phone'];

    protected $hidden = ['token_hash', 'engineering_office_id', 'invited_by', 'invited_user_id'];

    protected $casts = [
        'invited_user_id' => 'integer',
        'expires_at' => 'datetime',
        'accepted_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    public function office(): BelongsTo
    {
        return $this->belongsTo(EngineeringOffice::class, 'engineering_office_id');
    }

    public function inviter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invited_by');
    }
}
