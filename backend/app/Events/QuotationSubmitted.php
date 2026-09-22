<?php

namespace App\Events;

use App\Models\Quotation;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class QuotationSubmitted
{
    use Dispatchable;
    use SerializesModels;

    public function __construct(
        public Quotation $quotation,
    ) {}
}
