<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Contest */
class ContestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'access_level' => $this->access_level->value,
            'starts_at' => $this->starts_at->toIso8601String(),
            'ends_at' => $this->ends_at->toIso8601String(),
            'closed_at' => $this->closed_at?->toIso8601String(),
            'prize_title' => $this->prize_title,
            'prize_description' => $this->prize_description,
            'is_active' => $this->is_active,
            'is_featured' => $this->is_featured,
            'display_weight' => $this->display_weight,
            'is_open' => $this->isOpen(),
            'has_ended' => $this->hasEnded(),
            'questions_count' => $this->whenCounted('questions'),
            'can_participate' => $this->when(
                isset($this->can_participate),
                (bool) $this->can_participate,
            ),
            'user_participation' => $this->when(
                $this->relationLoaded('participations') && $this->participations->isNotEmpty(),
                fn () => new ParticipationResource($this->participations->first()),
            ),
        ];
    }
}
