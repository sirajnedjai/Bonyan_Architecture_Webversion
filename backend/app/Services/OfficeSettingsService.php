<?php

namespace App\Services;

use App\Enums\QuotationStatus;
use App\Models\Contract;
use App\Models\EngineeringOffice;
use App\Models\OfficeSetting;
use App\Models\Payment;
use App\Models\Quotation;
use DateTimeZone;

class OfficeSettingsService
{
    public const DEFAULT_TIMEZONE = 'UTC';

    public const DEFAULT_CURRENCY = 'DZD';

    /** @return array<int, array{value: string, label: string, symbol: string}> */
    public function currencies(): array
    {
        return [[
            'value' => self::DEFAULT_CURRENCY,
            'label' => 'Algerian Dinar',
            'symbol' => self::DEFAULT_CURRENCY,
        ]];
    }

    /** @return array<int, string> */
    public function supportedCurrencyCodes(): array
    {
        return array_column($this->currencies(), 'value');
    }

    /** @return array<int, array{value: string, label: string}> */
    public function timezones(): array
    {
        return array_map(
            fn (string $timezone): array => ['value' => $timezone, 'label' => $timezone],
            DateTimeZone::listIdentifiers(),
        );
    }

    public function resolve(EngineeringOffice $office): OfficeSetting
    {
        $setting = $office->setting()->firstOrCreate([], [
            'timezone' => self::DEFAULT_TIMEZONE,
            'currency' => self::DEFAULT_CURRENCY,
        ]);

        // Existing rows predate the deterministic V1 currency default.
        if ($setting->currency === null) {
            $setting->forceFill(['currency' => self::DEFAULT_CURRENCY])->save();
        }

        return $setting;
    }

    public function currencyLockReason(EngineeringOffice $office): ?string
    {
        $acceptedQuotation = Quotation::query()
            ->where('proposer_type', EngineeringOffice::class)
            ->where('proposer_id', $office->id)
            ->where('status', QuotationStatus::Accepted->value)
            ->exists();

        if ($acceptedQuotation) {
            return 'financial_activity';
        }

        $contracts = Contract::query()
            ->whereHas('quotation', fn ($query) => $query
                ->where('proposer_type', EngineeringOffice::class)
                ->where('proposer_id', $office->id))
            ->exists();

        if ($contracts) {
            return 'financial_activity';
        }

        $payments = Payment::query()
            ->whereHas('contract.quotation', fn ($query) => $query
                ->where('proposer_type', EngineeringOffice::class)
                ->where('proposer_id', $office->id))
            ->exists();

        return $payments ? 'financial_activity' : null;
    }
}
