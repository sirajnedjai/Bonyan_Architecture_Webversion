<?php

namespace App\Services;

use App\Enums\NotificationType;
use App\Models\EngineerInvitation;
use App\Models\Notification;
use App\Models\User;

class EngineerInvitationNotifications
{
    public function received(EngineerInvitation $invitation, User $recipient): void
    {
        Notification::create(['user_id' => $recipient->id, 'type' => NotificationType::EngineerInvitationReceived, 'title' => 'Engineering Office Invitation', 'body' => $invitation->office->name.' has invited you to join their engineering team.', 'data' => ['invitation_id' => $invitation->id]]);
    }

    public function response(EngineerInvitation $invitation, User $engineer, bool $accepted): void
    {
        $office = $invitation->office;
        Notification::create(['user_id' => $office->user_id, 'type' => $accepted ? NotificationType::EngineerInvitationAccepted : NotificationType::EngineerInvitationDeclined, 'title' => $accepted ? 'Engineer Invitation Accepted' : 'Engineer Invitation Declined', 'body' => $engineer->name.($accepted ? ' has accepted your invitation and joined your engineering office.' : ' has declined your invitation to join your engineering office.'), 'data' => ['invitation_id' => $invitation->id]]);
    }

    public function invitation(Notification $notification): ?array
    {
        $id = $notification->data['invitation_id'] ?? null;
        if (! $id || ! in_array($notification->type, [NotificationType::EngineerInvitationReceived, NotificationType::EngineerInvitationAccepted, NotificationType::EngineerInvitationDeclined], true)) return null;
        $invitation = EngineerInvitation::with('office')->find($id);
        if (! $invitation) return null;
        if ($notification->type === NotificationType::EngineerInvitationReceived && $invitation->invited_user_id !== $notification->user_id) return null;
        if ($notification->type !== NotificationType::EngineerInvitationReceived && $invitation->office->user_id !== $notification->user_id) return null;
        $status = $invitation->status === 'pending' && $invitation->expires_at->isPast() ? 'expired' : $invitation->status;
        return ['id' => $invitation->id, 'office_name' => $invitation->office->name, 'office_verified' => (bool) $invitation->office->is_verified, 'status' => $status, 'created_at' => $invitation->created_at?->toIso8601String(), 'expires_at' => $invitation->expires_at?->toIso8601String()];
    }
}
