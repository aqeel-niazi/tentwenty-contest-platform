<?php

namespace App\Services;

use App\Models\Contest;
use App\Models\Prize;

class PrizeAwardService
{
    public function __construct(
        private readonly ContestParticipationRankingService $rankingService,
    ) {}

    public function awardForContest(Contest $contest): ?Prize
    {
        $topParticipation = $this->rankingService->topSubmission($contest->id);

        if (! $topParticipation || $topParticipation->correct_answers_count === 0) {
            return null;
        }

        return Prize::query()->updateOrCreate(
            ['contest_id' => $contest->id],
            [
                'user_id' => $topParticipation->user_id,
                'contest_participation_id' => $topParticipation->id,
                'prize_title' => $contest->prize_title,
                'prize_description' => $contest->prize_description,
                'winning_score' => $topParticipation->score,
                'awarded_at' => now(),
            ],
        );
    }
}
