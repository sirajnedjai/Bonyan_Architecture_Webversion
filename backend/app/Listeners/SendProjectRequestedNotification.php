<?php

namespace App\Listeners;

use App\Events\ProjectRequested;
use App\Jobs\DispatchProjectRequestedNotificationJob;

class SendProjectRequestedNotification
{
    public function handle(ProjectRequested $event): void
    {
        DispatchProjectRequestedNotificationJob::dispatch($event->projectRequest);
    }
}
