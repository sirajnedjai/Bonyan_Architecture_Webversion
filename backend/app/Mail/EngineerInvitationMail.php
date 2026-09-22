<?php

namespace App\Mail;

use App\Models\EngineerInvitation;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class EngineerInvitationMail extends Mailable
{
    use Queueable;
    use SerializesModels;

    public function __construct(
        public EngineerInvitation $invitation,
        public string $officeName,
        public string $setupUrl,
    ) {}

    public function build(): self
    {
        return $this->subject('You are invited to join '.$this->officeName.' on BONYAN')
            ->text('emails.engineer-invitation');
    }
}
