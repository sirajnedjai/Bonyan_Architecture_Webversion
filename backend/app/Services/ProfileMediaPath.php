<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;

class ProfileMediaPath
{
    public static function valid(?string $path): bool
    {
        return is_string($path) && preg_match('#^profile-media/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg)$#D', $path) === 1;
    }

    public static function exists(?string $path): bool
    {
        return self::valid($path) && Storage::disk('local')->exists($path);
    }
}
