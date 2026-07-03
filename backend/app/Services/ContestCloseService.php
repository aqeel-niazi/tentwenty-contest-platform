<?php

namespace App\Services;

use App\Enums\ContestCloseScheduleStatus;
use App\Models\Contest;
use App\Models\ContestCloseSchedule;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ContestCloseService
{
    public function __construct(
        private readonly PrizeAwardService $prizeAwardService,
        private readonly ContestNotificationService $contestNotificationService,
    ) {}

    /**
     * Queue entry point: only closes when the schedule is still pending and the contest is open.
     */
    public function executeScheduledClose(int $scheduleId): void
    {
        $schedule = ContestCloseSchedule::query()->with('contest')->find($scheduleId);

        if (! $schedule) {
            Log::warning('CloseContestJob: schedule not found', ['schedule_id' => $scheduleId]);

            return;
        }

        if ($schedule->status !== ContestCloseScheduleStatus::Pending) {
            return;
        }

        $contest = $schedule->contest;

        if (! $contest) {
            $this->markScheduleCancelled($schedule);

            return;
        }

        if ($contest->closed_at !== null) {
            $this->markScheduleCompleted($schedule);

            return;
        }

        if (! $contest->is_active) {
            $this->markScheduleCancelled($schedule);

            return;
        }

        if ($schedule->execute_at->isFuture()) {
            return;
        }

        $this->closeContest($contest, $schedule);
    }

    public function closeContest(Contest $contest, ?ContestCloseSchedule $schedule = null): void
    {
        if ($contest->closed_at !== null) {
            if ($schedule) {
                $this->markScheduleCompleted($schedule);
            } else {
                $this->markPendingSchedulesCompleted($contest);
            }

            return;
        }

        DB::transaction(function () use ($contest, $schedule) {
            $contest->update([
                'is_active' => false,
                'closed_at' => now(),
            ]);

            $this->prizeAwardService->awardForContest($contest->fresh());

            $this->contestNotificationService->notifyContestClosed($contest->fresh());

            if ($schedule) {
                $this->markScheduleCompleted($schedule);
            } else {
                $this->markPendingSchedulesCompleted($contest);
            }
        });
    }

    private function markScheduleCompleted(ContestCloseSchedule $schedule): void
    {
        if ($schedule->status !== ContestCloseScheduleStatus::Pending) {
            return;
        }

        $schedule->update([
            'status' => ContestCloseScheduleStatus::Completed,
            'completed_at' => now(),
        ]);
    }

    private function markScheduleCancelled(ContestCloseSchedule $schedule): void
    {
        if ($schedule->status !== ContestCloseScheduleStatus::Pending) {
            return;
        }

        $schedule->update([
            'status' => ContestCloseScheduleStatus::Cancelled,
            'completed_at' => now(),
        ]);
    }

    private function markPendingSchedulesCompleted(Contest $contest): void
    {
        ContestCloseSchedule::query()
            ->where('contest_id', $contest->id)
            ->where('status', ContestCloseScheduleStatus::Pending)
            ->update([
                'status' => ContestCloseScheduleStatus::Completed,
                'completed_at' => now(),
            ]);
    }
}
