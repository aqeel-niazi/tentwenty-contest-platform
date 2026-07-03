<?php

namespace App\Services;

use App\Enums\ContestCloseScheduleStatus;
use App\Jobs\CloseContestJob;
use App\Models\Contest;
use App\Models\ContestCloseSchedule;
use Illuminate\Support\Carbon;

class ContestCloseSchedulerService
{
    public const QUEUE_NAME = 'contest-close';

    public function __construct(private readonly ContestCloseService $closeService) {}

    /**
     * Schedule (or reschedule) a database queue job to close the contest at ends_at.
     */
    public function sync(Contest $contest): void
    {
        $this->cancelPending($contest);

        if (! $contest->is_active || $contest->closed_at !== null) {
            return;
        }

        $executeAt = $contest->ends_at instanceof Carbon
            ? $contest->ends_at
            : Carbon::parse($contest->ends_at);

        $schedule = ContestCloseSchedule::query()->create([
            'contest_id' => $contest->id,
            'execute_at' => $executeAt,
            'status' => ContestCloseScheduleStatus::Pending,
        ]);

        if ($executeAt->isPast()) {
            $this->closeService->closeContest($contest->fresh(), $schedule);

            return;
        }

        CloseContestJob::dispatch($schedule->id)->delay($executeAt);
    }

    /**
     * Invalidate pending schedules. Queued jobs may still run but will no-op safely.
     */
    public function cancelPending(Contest $contest): void
    {
        ContestCloseSchedule::query()
            ->where('contest_id', $contest->id)
            ->where('status', ContestCloseScheduleStatus::Pending)
            ->update([
                'status' => ContestCloseScheduleStatus::Cancelled,
                'completed_at' => now(),
            ]);
    }

    /**
     * Process schedules that are due but whose queue job may have been missed.
     */
    public function dispatchDueSchedules(): int
    {
        $due = ContestCloseSchedule::query()
            ->with('contest')
            ->where('status', ContestCloseScheduleStatus::Pending)
            ->where('execute_at', '<=', now())
            ->get();

        foreach ($due as $schedule) {
            CloseContestJob::dispatch($schedule->id);
        }

        return $due->count();
    }
}
