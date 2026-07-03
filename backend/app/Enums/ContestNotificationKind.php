<?php

namespace App\Enums;

enum ContestNotificationKind: string
{
    case StartReminder = 'start_reminder';
    case StartAdmin = 'start_admin';
    case CloseParticipants = 'close_participants';
    case CloseAdmin = 'close_admin';
}
