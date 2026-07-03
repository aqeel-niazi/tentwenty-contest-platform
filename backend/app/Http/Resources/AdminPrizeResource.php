<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Prize */
class AdminPrizeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'prize_title' => $this->prize_title,
            'prize_description' => $this->prize_description,
            'winning_score' => $this->winning_score,
            'winning_correct_answers_count' => $this->whenLoaded(
                'participation',
                fn () => $this->participation?->correct_answers_count,
            ),
            'winning_duration_seconds' => $this->whenLoaded(
                'participation',
                fn () => $this->participation?->duration_seconds,
            ),
            'awarded_at' => $this->awarded_at->toIso8601String(),
            'user' => new UserResource($this->whenLoaded('user')),
            'contest' => new AdminContestResource($this->whenLoaded('contest')),
            'participation_id' => $this->contest_participation_id,
        ];
    }
}
