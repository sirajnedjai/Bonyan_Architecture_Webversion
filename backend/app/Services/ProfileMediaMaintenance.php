<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class ProfileMediaMaintenance
{
    /** Serialize managed file writes, reference changes and reconciliation on this storage volume. */
    public function locked(callable $callback): mixed
    {
        $lock = fopen(storage_path('framework/profile-media.lock'), 'c');
        if ($lock === false || ! flock($lock, LOCK_EX)) throw new RuntimeException('Unable to lock profile media.');
        try { return $callback(); }
        finally { flock($lock, LOCK_UN); fclose($lock); }
    }

    public function referenced(string $path): bool
    {
        return DB::table('engineering_offices')->where('logo_path', $path)->orWhere('cover_image_path', $path)->exists()
            || DB::table('users')->where('avatar_path', $path)->exists()
            || DB::table('independent_engineers')->where('cover_image_path', $path)->exists();
    }

    public function cleanup(?string $path): bool
    {
        if (! ProfileMediaPath::valid($path) || $this->referenced($path)) return true;
        $disk = Storage::disk('local');
        return ! $disk->exists($path) || $disk->delete($path);
    }
}
