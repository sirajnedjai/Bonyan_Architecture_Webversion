<?php

namespace App\Listeners;

use App\Events\QuotationSubmitted;
use App\Jobs\DispatchQuotationSubmittedNotificationJob;

class SendQuotationSubmittedNotification
{
    public function handle(QuotationSubmitted $event): void
    {
        DispatchQuotationSubmittedNotificationJob::dispatch($event->quotation);
    }
}
