<?php

namespace App\Http\Resources;

use App\Models\OfficeSetting;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin OfficeSetting */
class OfficeSettingResource extends JsonResource
{
    public function __construct(OfficeSetting $resource, private readonly ?string $currencyLockReason = null)
    {
        parent::__construct($resource);
    }

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'timezone' => $this->timezone,
            'currency' => $this->currency,
            'currency_locked' => $this->currencyLockReason !== null,
            'currency_lock_reason' => $this->when($this->currencyLockReason !== null, $this->currencyLockReason),
        ];
    }
}
