<?php

namespace App\Services;

use App\Actions\SubmitQuotationAction;
use App\DTOs\QuotationData;
use App\Models\Quotation;

class QuotationService
{
    public function __construct(
        protected SubmitQuotationAction $submitQuotationAction,
    ) {}

    public function submit(QuotationData $data): Quotation
    {
        return $this->submitQuotationAction->execute($data);
    }
}
