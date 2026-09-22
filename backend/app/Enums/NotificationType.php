<?php

namespace App\Enums;

enum NotificationType: string
{
    case System = 'system';
    case Project = 'project';
    case Quotation = 'quotation';
    case Review = 'review';
    case Message = 'message';
}
