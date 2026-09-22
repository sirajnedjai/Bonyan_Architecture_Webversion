<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OfficeSpecialization extends Model
{
    use HasFactory;

    protected $fillable = [
        'office_id',
        'label',
    ];

    public function office(): BelongsTo
    {
        return $this->belongsTo(EngineeringOffice::class, 'office_id');
    }
}
