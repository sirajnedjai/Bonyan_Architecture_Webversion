<?php

namespace App\Enums;

enum NotificationType: string
{
    case System = 'system';
    case Project = 'project';
    case Quotation = 'quotation';
    case Review = 'review';
    case Message = 'message';
    case EngineerInvitationReceived = 'engineer_invitation_received';
    case EngineerInvitationAccepted = 'engineer_invitation_accepted';
    case EngineerInvitationDeclined = 'engineer_invitation_declined';
}
