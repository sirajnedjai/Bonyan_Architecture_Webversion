<?php

namespace App\Actions;

use App\DTOs\QuotationData;
use App\Enums\QuotationStatus;
use App\Events\QuotationSubmitted;
use App\Models\Quotation;

class SubmitQuotationAction
{
    public function execute(QuotationData $data): Quotation
    {
        $quotation = Quotation::query()->create([
            'project_request_id' => $data->projectRequestId,
            'proposer_type' => $data->proposerType,
            'proposer_id' => $data->proposerId,
            'amount' => $data->amount,
            'summary' => $data->summary,
            'valid_until' => $data->validUntil,
            'status' => QuotationStatus::Submitted,
        ]);

        event(new QuotationSubmitted($quotation));

        return $quotation;
    }
}
