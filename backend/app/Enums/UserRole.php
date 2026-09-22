<?php

namespace App\Enums;

enum UserRole: string
{
    case Admin = 'admin';
    case Client = 'client';
    case Office = 'office';
    case Engineer = 'engineer';
}
