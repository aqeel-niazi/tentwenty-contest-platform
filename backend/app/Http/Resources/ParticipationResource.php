<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\ContestParticipation */
class ParticipationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isWinner = $this->relationLoaded('prize') && $this->prize !== null;
        $contestEnded = $this->relationLoaded('contest') && $this->contest?->hasEnded();
        $outcome = $isWinner ? 'won' : ($contestEnded ? 'lost' : 'pending');

        return [
            'id' => $this->id,
            'contest_id' => $this->contest_id,
            'score' => $this->score,
            'correct_answers_count' => $this->correct_answers_count,
            'duration_seconds' => $this->duration_seconds,
            'status' => $this->status->value,
            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'is_winner' => $isWinner,
            'outcome' => $outcome,
            'prize_title' => $this->whenLoaded('prize', fn () => $this->prize?->prize_title),
            'contest' => new ContestResource($this->whenLoaded('contest')),
        ];
    }
}
