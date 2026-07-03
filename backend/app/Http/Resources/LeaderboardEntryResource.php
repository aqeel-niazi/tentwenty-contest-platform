<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\ContestParticipation */
class LeaderboardEntryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'rank' => $this->rank,
            'score' => $this->score,
            'correct_answers_count' => $this->correct_answers_count,
            'duration_seconds' => $this->duration_seconds,
            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'user' => [
                'id' => $this->user->id,
                'name' => $this->user->name,
            ],
            'is_winner' => (bool) ($this->is_winner ?? false),
        ];
    }
}
