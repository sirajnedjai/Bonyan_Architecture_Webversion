<?php

namespace App\Providers;

use App\Events\ProjectRequested;
use App\Events\QuotationSubmitted;
use App\Listeners\SendProjectRequestedNotification;
use App\Listeners\SendQuotationSubmittedNotification;
use Illuminate\Foundation\Support\Providers\EventServiceProvider as ServiceProvider;

class EventServiceProvider extends ServiceProvider
{
    protected $listen = [
        ProjectRequested::class => [
            SendProjectRequestedNotification::class,
        ],
        QuotationSubmitted::class => [
            SendQuotationSubmittedNotification::class,
        ],
    ];

    public function shouldDiscoverEvents(): bool
    {
        return false;
    }
}
