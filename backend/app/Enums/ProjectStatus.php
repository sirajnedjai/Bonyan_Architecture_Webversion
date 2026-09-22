<?php

namespace App\Enums;

enum ProjectStatus: string
{
    case Draft = 'draft';
    case Pending = 'pending';
    case Active = 'active';
    case OnHold = 'on_hold';
    case Completed = 'completed';
    case Cancelled = 'cancelled';
}
