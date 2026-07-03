<?php

use App\Services\ContestCloseSchedulerService;
use App\Services\ContestNotificationSchedulerService;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('contests:dispatch-due-closes', function () {
    $count = app(ContestCloseSchedulerService::class)->dispatchDueSchedules();
    $this->info("Dispatched {$count} due contest close job(s).");
})->purpose('Dispatch queue jobs for contests whose close time has passed');

Artisan::command('contests:dispatch-due-notifications', function () {
    $count = app(ContestNotificationSchedulerService::class)->dispatchDueSchedules();
    $this->info("Dispatched {$count} due contest notification job(s).");
})->purpose('Dispatch queue jobs for due contest notification schedules');

/*
|--------------------------------------------------------------------------
| Scheduler — runs via: php artisan schedule:work
|--------------------------------------------------------------------------
|
| Every minute:
| 1. Safety net: dispatch jobs for any due schedules missed by the queue
| 2. Process the database queue (contest-close + notifications)
|
*/
Schedule::command('contests:dispatch-due-closes')->everyMinute();
Schedule::command('contests:dispatch-due-notifications')->everyMinute();

Schedule::command('queue:work', [
    'database',
    '--queue='.ContestCloseSchedulerService::QUEUE_NAME.','.ContestNotificationSchedulerService::QUEUE_NAME,
    '--stop-when-empty',
    '--max-time=55',
])->everyMinute()->withoutOverlapping();
