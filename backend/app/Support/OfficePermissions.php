<?php

namespace App\Support;

class OfficePermissions
{
    /** @return array<int, array{group: string, permissions: array<int, array{key: string, label: string}>}> */
    public static function groups(): array
    {
        return config('office_permissions.groups', []);
    }

    /** @return array<int, string> */
    public static function keys(): array
    {
        return collect(self::groups())
            ->flatMap(fn (array $group) => $group['permissions'])
            ->pluck('key')
            ->values()
            ->all();
    }

    public static function isKnown(string $permission): bool
    {
        return in_array($permission, self::keys(), true);
    }

    /** @param array<int, mixed> $permissions
     * @return array<int, string>
     */
    public static function normalize(array $permissions): array
    {
        $aliases = config('office_permissions.legacy_aliases', []);

        $keys = self::keys();

        return collect($permissions)
            ->filter(fn (mixed $permission) => is_string($permission))
            ->map(fn (string $permission) => $aliases[$permission] ?? $permission)
            ->filter(fn (string $permission) => self::isKnown($permission))
            ->unique()
            ->sortBy(fn (string $permission) => array_search($permission, $keys, true))
            ->values()
            ->all();
    }
}
