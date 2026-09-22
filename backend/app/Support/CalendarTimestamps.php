<?php

namespace App\Support;

use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

class CalendarTimestamps
{
    public static function offsetAwareRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            if ($value === null || ! is_string($value) || ! preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/', $value)) {
                $fail("The {$attribute} must be an ISO 8601 timestamp with a timezone offset.");
            }
        };
    }

    public static function utc(string $value): Carbon
    {
        return Carbon::parse($value)->utc();
    }

    /** @param array<string, mixed> $data @return array<string, mixed> */
    public static function normalize(array $data): array
    {
        foreach (['starts_at', 'ends_at'] as $field) {
            if (array_key_exists($field, $data) && $data[$field] !== null) {
                $data[$field] = self::utc($data[$field]);
            }
        }
        if (array_key_exists('title', $data)) {
            $data['title'] = trim($data['title']);
        }

        return $data;
    }

    public static function assertInterval(?Carbon $startsAt, ?Carbon $endsAt): void
    {
        if ($startsAt === null || ($endsAt !== null && $endsAt->lt($startsAt))) {
            throw ValidationException::withMessages([
                'ends_at' => ['The end timestamp must be on or after the start timestamp.'],
            ]);
        }
    }

    /** @param Builder<Model>|HasMany<Model> $events */
    public static function applyRange(Builder|HasMany $events, ?Carbon $from, ?Carbon $to): void
    {
        if (! $from && ! $to) {
            return;
        }
        $events->where(function (Builder $query) use ($from, $to): void {
            if ($from && $to) {
                $query->where(function (Builder $overlap) use ($from, $to): void {
                    $overlap->where(function (Builder $points) use ($from, $to): void {
                        $points->whereNull('ends_at')->whereBetween('starts_at', [$from, $to]);
                    })->orWhere(function (Builder $ranges) use ($from, $to): void {
                        $ranges->whereNotNull('ends_at')->where('starts_at', '<=', $to)->where('ends_at', '>=', $from);
                    });
                });

                return;
            }
            if ($from) {
                $query->where(function (Builder $after) use ($from): void {
                    $after->where(function (Builder $points) use ($from): void {
                        $points->whereNull('ends_at')->where('starts_at', '>=', $from);
                    })->orWhere(function (Builder $ranges) use ($from): void {
                        $ranges->whereNotNull('ends_at')->where('ends_at', '>=', $from);
                    });
                });

                return;
            }
            $query->where('starts_at', '<=', $to);
        });
    }
}
