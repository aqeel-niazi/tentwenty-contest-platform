<?php

namespace App\Services;

use App\Enums\ContestAccessLevel;
use App\Enums\NotificationType;
use App\Enums\ParticipationStatus;
use App\Enums\UserRole;
use App\Models\Contest;
use App\Models\ContestParticipation;
use App\Models\Prize;
use App\Models\User;
use Illuminate\Support\Collection;

class ContestNotificationService
{
    public function __construct(
        private readonly NotificationService $notificationService,
        private readonly ContestParticipationRankingService $rankingService,
    ) {}

    public function notifyContestCreated(Contest $contest): void
    {
        $users = $this->eligibleUsersForContest($contest);

        $title = 'New contest available';
        $body = sprintf(
            'A new %s contest "%s" is scheduled from %s to %s. Prize: %s.',
            $contest->access_level->value,
            $contest->name,
            $contest->starts_at->format('M j, Y g:i A'),
            $contest->ends_at->format('M j, Y g:i A'),
            $contest->prize_title,
        );

        $this->notificationService->notifyUsers(
            $users,
            NotificationType::ContestCreated,
            $title,
            $body,
            $contest,
            ['contest_id' => $contest->id],
        );
    }

    public function notifyStartingSoon(Contest $contest): void
    {
        $participants = $this->contestParticipants($contest);

        if ($participants->isEmpty()) {
            return;
        }

        $title = 'Contest starts in 5 minutes';
        $body = sprintf(
            '"%s" starts at %s. Join now if you have not entered yet.',
            $contest->name,
            $contest->starts_at->format('M j, Y g:i A'),
        );

        $this->notificationService->notifyUsers(
            $participants,
            NotificationType::ContestStartingSoon,
            $title,
            $body,
            $contest,
            ['contest_id' => $contest->id],
        );
    }

    public function notifyAdminsContestStartingSoon(Contest $contest): void
    {
        $title = 'Contest starting soon';
        $body = sprintf(
            '"%s" starts in 5 minutes (%s). %d participant(s) registered.',
            $contest->name,
            $contest->starts_at->format('M j, Y g:i A'),
            $contest->participations()->count(),
        );

        $this->notificationService->notifyAdmins(
            NotificationType::ContestStartedAdmin,
            $title,
            $body,
            $contest,
            ['contest_id' => $contest->id],
        );
    }

    public function notifyContestClosed(Contest $contest): void
    {
        $contest->loadMissing(['prize']);

        $winnerParticipationId = Prize::query()
            ->where('contest_id', $contest->id)
            ->value('participation_id');

        $ranked = $this->rankingService
            ->rankedSubmissionsQuery($contest->id)
            ->with('user')
            ->get();

        $rankByParticipationId = [];
        $rank = 1;
        foreach ($ranked as $participation) {
            $rankByParticipationId[$participation->id] = $rank;
            $rank++;
        }

        $participations = ContestParticipation::query()
            ->where('contest_id', $contest->id)
            ->with('user')
            ->get();

        foreach ($participations as $participation) {
            $user = $participation->user;
            if (! $user) {
                continue;
            }

            $isWinner = $winnerParticipationId === $participation->id;
            $position = $rankByParticipationId[$participation->id] ?? null;

            if ($participation->status === ParticipationStatus::InProgress) {
                $statusLabel = 'Did not submit';
                $outcome = 'incomplete';
            } elseif ($isWinner) {
                $statusLabel = 'Submitted — Winner';
                $outcome = 'won';
            } else {
                $statusLabel = 'Submitted — Not a winner';
                $outcome = 'lost';
            }

            $positionText = $position !== null
                ? "Your rank: #{$position}."
                : 'You did not rank on the leaderboard.';

            $title = $isWinner ? 'You won the contest!' : 'Contest ended';
            $body = sprintf(
                '"%s" has ended. Status: %s. %s',
                $contest->name,
                $statusLabel,
                $positionText,
            );

            if ($isWinner && $contest->prize_title) {
                $body .= sprintf(' Prize: %s.', $contest->prize_title);
            }

            $this->notificationService->notifyUser(
                $user,
                NotificationType::ContestEnded,
                $title,
                $body,
                $contest,
                [
                    'contest_id' => $contest->id,
                    'participation_id' => $participation->id,
                    'position' => $position,
                    'outcome' => $outcome,
                    'status' => $participation->status->value,
                ],
            );
        }

        $winnerName = $ranked->first()?->user?->name ?? 'No winner';
        $adminTitle = 'Contest ended';
        $adminBody = sprintf(
            '"%s" closed at %s. Winner: %s. Total participants: %d.',
            $contest->name,
            ($contest->closed_at ?? now())->format('M j, Y g:i A'),
            $winnerName,
            $participations->count(),
        );

        $this->notificationService->notifyAdmins(
            NotificationType::ContestEndedAdmin,
            $adminTitle,
            $adminBody,
            $contest,
            ['contest_id' => $contest->id],
        );
    }

    private function eligibleUsersForContest(Contest $contest): Collection
    {
        $query = User::query()->where('role', '!=', UserRole::Admin);

        if ($contest->access_level === ContestAccessLevel::Vip) {
            $query->where('role', UserRole::Vip);
        }

        return $query->get();
    }

    private function contestParticipants(Contest $contest): Collection
    {
        return User::query()
            ->whereIn(
                'id',
                ContestParticipation::query()
                    ->where('contest_id', $contest->id)
                    ->pluck('user_id'),
            )
            ->get();
    }
}
