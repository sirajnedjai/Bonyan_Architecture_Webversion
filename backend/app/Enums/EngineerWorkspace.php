<?php

namespace App\Enums;

enum EngineerWorkspace: string
{
    case Office = 'office';
    case Independent = 'independent';
    case Unresolved = 'unresolved';
}
