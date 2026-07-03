<?php

namespace App\Services;

use App\Enums\ParticipationStatus;
use App\Models\ContestParticipation;
use Illuminate\Database\Eloquent\Builder;

class ContestParticipationRankingService
{
    public function rankedSubmissionsQuery(int $contestId): Builder
    {
        return ContestParticipation::query()
            ->where('contest_id', $contestId)
            ->where('status', ParticipationStatus::Submitted)
            ->orderByDesc('correct_answers_count')
            ->orderByRaw('duration_seconds IS NULL')
            ->orderBy('duration_seconds')
            ->orderByDesc('score')
            ->orderBy('submitted_at');
    }

    public function topSubmission(int $contestId): ?ContestParticipation
    {
        return $this->rankedSubmissionsQuery($contestId)->first();
    }
}
