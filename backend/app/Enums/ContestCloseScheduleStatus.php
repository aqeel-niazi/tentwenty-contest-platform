<?php

namespace App\Enums;

enum ContestCloseScheduleStatus: string
{
    case Pending = 'pending';
    case Completed = 'completed';
    case Cancelled = 'cancelled';
}
