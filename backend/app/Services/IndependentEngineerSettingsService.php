<?php

namespace App\Services;

use App\Models\IndependentEngineerSetting;
use DateTimeZone;

class IndependentEngineerSettingsService
{
    public const DEFAULT_TIMEZONE = 'UTC';
    public const CURRENCY = 'DZD';

    public function resolve(int $userId): IndependentEngineerSetting
    {
        return IndependentEngineerSetting::query()->firstOrCreate(['user_id' => $userId], [
            'timezone' => self::DEFAULT_TIMEZONE,
        ]);
    }

    /** @return array<int, array{value:string,label:string}> */
    public function timezones(): array
    {
        return array_map(fn (string $timezone): array => ['value' => $timezone, 'label' => $timezone], DateTimeZone::listIdentifiers());
    }
}
