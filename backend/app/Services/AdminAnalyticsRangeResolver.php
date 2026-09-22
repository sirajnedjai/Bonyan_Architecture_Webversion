<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

final class AdminAnalyticsRangeResolver
{
    /** @return array{key:string,start:?CarbonImmutable,end:CarbonImmutable,granularity:string} */
    public function resolve(Request $request): array
    {
        $key = (string) $request->query('range', '30d');
        $end = CarbonImmutable::now()->endOfDay();
        $start = match ($key) {
            '7d' => $end->subDays(6)->startOfDay(),
            '30d' => $end->subDays(29)->startOfDay(),
            '90d' => $end->subDays(89)->startOfDay(),
            'year' => $end->startOfYear(),
            'all' => null,
            default => throw ValidationException::withMessages(['range' => 'Unsupported analytics range.']),
        };
        return ['key' => $key, 'start' => $start, 'end' => $end, 'granularity' => in_array($key, ['year', 'all'], true) ? 'month' : 'day'];
    }
}
