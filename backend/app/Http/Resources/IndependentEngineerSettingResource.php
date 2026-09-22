<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class IndependentEngineerSettingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'timezone' => $this->timezone ?: 'UTC',
            'currency' => 'DZD',
        ];
    }
}
