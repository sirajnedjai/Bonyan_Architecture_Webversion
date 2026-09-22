Hello {{ $invitation->name }},

{{ $officeName }} has invited you to join its engineering team on BONYAN.

Use the secure link below to review the invitation and complete your setup. This invitation is intended for {{ $invitation->email }}.

{{ $setupUrl }}

This invitation expires on {{ $invitation->expires_at?->format('F j, Y, g:i A T') }}.

If you were not expecting this invitation, you can ignore this email.

BONYAN
