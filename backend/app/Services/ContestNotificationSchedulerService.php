<?php

namespace App\Services;

use App\Enums\ContestNotificationKind;
use App\Enums\NotificationScheduleStatus;
use App\Jobs\ContestNotificationJob;
use App\Models\Contest;
use App\Models\ContestNotificationSchedule;
use Illuminate\Support\Carbon;

class ContestNotificationSchedulerService
{
    public const QUEUE_NAME = 'notifications';

    public function __construct(private readonly ContestNotificationService $contestNotificationService) {}

    public function onContestCreated(Contest $contest): void
    {
        $this->contestNotificationService->notifyContestCreated($contest);
        $this->sync($contest);
    }

    public function sync(Contest $contest): void
    {
        $this->cancelPending($contest);

        if (! $contest->is_active || $contest->closed_at !== null) {
            return;
        }

        $startsAt = $contest->starts_at instanceof Carbon
            ? $contest->starts_at
            : Carbon::parse($contest->starts_at);

        $reminderAt = $startsAt->copy()->subMinutes(5);

        if ($reminderAt->isFuture()) {
            $this->schedule($contest, ContestNotificationKind::StartReminder, $reminderAt);
            $this->schedule($contest, ContestNotificationKind::StartAdmin, $reminderAt);
        } elseif ($startsAt->isFuture()) {
            $this->dispatchNow($contest, ContestNotificationKind::StartReminder);
            $this->dispatchNow($contest, ContestNotificationKind::StartAdmin);
        }
    }

    public function cancelPending(Contest $contest): void
    {
        ContestNotificationSchedule::query()
            ->where('contest_id', $contest->id)
            ->where('status', NotificationScheduleStatus::Pending)
            ->update([
                'status' => NotificationScheduleStatus::Cancelled,
                'completed_at' => now(),
            ]);
    }

    public function dispatchDueSchedules(): int
    {
        $due = ContestNotificationSchedule::query()
            ->where('status', NotificationScheduleStatus::Pending)
            ->where('execute_at', '<=', now())
            ->get();

        foreach ($due as $schedule) {
            ContestNotificationJob::dispatch($schedule->id);
        }

        return $due->count();
    }

    public function executeScheduledNotification(int $scheduleId): void
    {
        $schedule = ContestNotificationSchedule::query()->with('contest')->find($scheduleId);

        if (! $schedule || $schedule->status !== NotificationScheduleStatus::Pending) {
            return;
        }

        $contest = $schedule->contest;

        if (! $contest || $contest->closed_at !== null || ! $contest->is_active) {
            $this->markCancelled($schedule);

            return;
        }

        if ($schedule->execute_at->isFuture()) {
            return;
        }

        match ($schedule->kind) {
            ContestNotificationKind::StartReminder => $this->contestNotificationService->notifyStartingSoon($contest),
            ContestNotificationKind::StartAdmin => $this->contestNotificationService->notifyAdminsContestStartingSoon($contest),
            default => null,
        };

        $this->markCompleted($schedule);
    }

    private function schedule(Contest $contest, ContestNotificationKind $kind, Carbon $executeAt): void
    {
        $schedule = ContestNotificationSchedule::query()->create([
            'contest_id' => $contest->id,
            'kind' => $kind,
            'execute_at' => $executeAt,
            'status' => NotificationScheduleStatus::Pending,
        ]);

        ContestNotificationJob::dispatch($schedule->id)->delay($executeAt);
    }

    private function dispatchNow(Contest $contest, ContestNotificationKind $kind): void
    {
        $schedule = ContestNotificationSchedule::query()->create([
            'contest_id' => $contest->id,
            'kind' => $kind,
            'execute_at' => now(),
            'status' => NotificationScheduleStatus::Pending,
        ]);

        ContestNotificationJob::dispatch($schedule->id);
    }

    private function markCompleted(ContestNotificationSchedule $schedule): void
    {
        if ($schedule->status !== NotificationScheduleStatus::Pending) {
            return;
        }

        $schedule->update([
            'status' => NotificationScheduleStatus::Completed,
            'completed_at' => now(),
        ]);
    }

    private function markCancelled(ContestNotificationSchedule $schedule): void
    {
        if ($schedule->status !== NotificationScheduleStatus::Pending) {
            return;
        }

        $schedule->update([
            'status' => NotificationScheduleStatus::Cancelled,
            'completed_at' => now(),
        ]);
    }
}
