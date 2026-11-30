<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\EngineeringOffice;
use App\Models\IndependentEngineer;
use App\Services\ProfileMediaPath;
use App\Services\ProfileMediaMaintenance;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ProfileMediaController extends Controller
{
    private function target(Request $request, string $kind, string $slot): array
    {
        abort_unless(in_array($slot, ['photo', 'cover'], true), 404);
        if ($kind === 'office') {
            abort_unless($request->user()->role === UserRole::Office && $request->user()->is_active, 403);
            return [$request->user()->engineeringOffice()->firstOrFail(), $slot === 'photo' ? 'logo_path' : 'cover_image_path'];
        }
        abort_unless($kind === 'engineer' && $request->user()->role === UserRole::Engineer && $request->user()->is_active, 403);
        $profile = app(\App\Services\IndependentEngineerAccess::class)->engineer($request->user());
        return [$slot === 'photo' ? $request->user() : $profile, $slot === 'photo' ? 'avatar_path' : 'cover_image_path'];
    }

    public function update(Request $request, string $kind, string $slot)
    {
        [$model, $column] = $this->target($request, $kind, $slot);
        $request->validate(['image' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:'.($slot === 'photo' ? 2048 : 5120)]]);
        $file = $request->file('image');
        $bytes = file_get_contents($file->getRealPath());
        $info = @getimagesizefromstring($bytes);
        if (! $info || ! in_array($info['mime'], ['image/jpeg', 'image/png', 'image/webp'], true) || $info[0] > 8192 || $info[1] > 8192 || $info[0] * $info[1] > 12000000) throw ValidationException::withMessages(['image' => 'Please select a valid JPEG, PNG, or WebP image.']);
        $image = @imagecreatefromstring($bytes);
        if (! $image) throw ValidationException::withMessages(['image' => 'The image could not be decoded.']);
        ob_start();
        $jpeg = $info['mime'] === 'image/jpeg';
        if ($jpeg) { $encoded = imagejpeg($image, null, 85); }
        else { imagealphablending($image, false); imagesavealpha($image, true); $encoded = imagepng($image, null, 6); }
        $clean = ob_get_clean(); imagedestroy($image);
        if (! $encoded || ! is_string($clean) || $clean === '') throw ValidationException::withMessages(['image' => 'The image could not be processed.']);
        return app(ProfileMediaMaintenance::class)->locked(function () use ($model, $column, $jpeg, $clean) {
        $disk = Storage::disk('local');
        $path = 'profile-media/'.Str::uuid().($jpeg ? '.jpg' : '.png');
        if (! $disk->put($path, $clean)) throw new \RuntimeException('Could not store profile image.');
        try {
            $old = DB::transaction(function () use ($model, $column, $path) {
                $locked = $model->newQuery()->lockForUpdate()->findOrFail($model->getKey());
                $previous = $locked->{$column}; $locked->{$column} = $path; $locked->save();
                return $previous;
            });
        } catch (\Throwable $e) { $disk->delete($path); throw $e; }
        if (! app(ProfileMediaMaintenance::class)->cleanup($old)) logger()->warning('Unable to clean up superseded profile media.', ['path' => $old]);
        return response()->json(['success' => true]);
        });
    }

    public function destroy(Request $request, string $kind, string $slot)
    {
        [$model, $column] = $this->target($request, $kind, $slot);
        return app(ProfileMediaMaintenance::class)->locked(function () use ($model, $column) {
        $old = DB::transaction(function () use ($model, $column) {
            $locked = $model->newQuery()->lockForUpdate()->findOrFail($model->getKey());
            $previous = $locked->{$column}; $locked->{$column} = null; $locked->save(); return $previous;
        });
        if (! app(ProfileMediaMaintenance::class)->cleanup($old)) logger()->warning('Unable to clean up removed profile media.', ['path' => $old]);
        return response()->json(['success' => true]);
        });
    }

    public function show(Request $request, string $kind, int $id, string $slot)
    {
        abort_unless(in_array($slot, ['photo', 'cover'], true), 404);
        if ($kind === 'office') {
            $profile = EngineeringOffice::query()->with('user')->findOrFail($id);
            $owner = $request->user() && $request->user()->id === $profile->user_id && $request->user()->is_active;
            abort_unless($owner || ($profile->is_verified && $profile->user?->is_active), 404);
            $path = $slot === 'photo' ? $profile->logo_path : $profile->cover_image_path;
        } elseif ($kind === 'engineer') {
            $profile = IndependentEngineer::query()->with('user.engineerProfile')->findOrFail($id);
            $owner = $request->user() && $request->user()->id === $profile->user_id && $request->user()->is_active;
            $user = $profile->user;
            abort_unless($owner || ($profile->status === 'active' && $user?->is_active && $user->role === UserRole::Engineer && $user->engineerProfile && $user->engineerProfile->engineering_office_id === null), 404);
            $path = $slot === 'photo' ? $user?->avatar_path : $profile->cover_image_path;
        } else abort(404);
        abort_unless(ProfileMediaPath::exists($path), 404);
        return response(Storage::disk('local')->get($path), 200, ['Content-Type' => str_ends_with($path, '.jpg') ? 'image/jpeg' : 'image/png', 'Cache-Control' => 'private, no-store', 'X-Content-Type-Options' => 'nosniff']);
    }
}
