<?php

namespace App\Jobs;

use App\Services\ContestCloseService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class CloseContestJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 120;

    public function __construct(public int $scheduleId)
    {
        $this->onQueue('contest-close');
    }

    public function handle(ContestCloseService $closeService): void
    {
        $closeService->executeScheduledClose($this->scheduleId);
    }
}
