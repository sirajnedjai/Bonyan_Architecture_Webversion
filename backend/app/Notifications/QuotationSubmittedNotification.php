<?php

namespace App\Notifications;

use App\Models\Quotation;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class QuotationSubmittedNotification extends Notification
{
    use Queueable;

    public function __construct(
        public Quotation $quotation,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'type' => 'quotation_submitted',
            'quotation_id' => $this->quotation->id,
        ];
    }
}
