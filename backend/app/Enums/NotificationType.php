<?php

namespace App\Enums;

enum NotificationType: string
{
    case ContestCreated = 'contest_created';
    case ContestStartingSoon = 'contest_starting_soon';
    case ContestStartedAdmin = 'contest_started_admin';
    case ContestEnded = 'contest_ended';
    case ContestEndedAdmin = 'contest_ended_admin';
    case MailConfigMissing = 'mail_config_missing';
}
