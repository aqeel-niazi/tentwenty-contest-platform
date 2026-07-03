<?php

namespace App\Jobs;

use App\Services\ContestNotificationSchedulerService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class ContestNotificationJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 120;

    public function __construct(public int $scheduleId)
    {
        $this->onQueue(ContestNotificationSchedulerService::QUEUE_NAME);
    }

    public function handle(ContestNotificationSchedulerService $scheduler): void
    {
        $scheduler->executeScheduledNotification($this->scheduleId);
    }
}
