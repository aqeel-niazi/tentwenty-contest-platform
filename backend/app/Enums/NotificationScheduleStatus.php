<?php

namespace App\Enums;

enum NotificationScheduleStatus: string
{
    case Pending = 'pending';
    case Completed = 'completed';
    case Cancelled = 'cancelled';
}
