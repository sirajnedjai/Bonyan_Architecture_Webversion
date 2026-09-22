<?php

namespace App\Support;

class DocumentFilename
{
    public static function normalize(string $filename): string
    {
        $filename = basename(str_replace('\\', '/', $filename));
        $filename = trim((string) preg_replace('/[\x00-\x1F\x7F]/u', '', $filename));

        return $filename !== '' && $filename !== '.' ? $filename : 'document';
    }
}
