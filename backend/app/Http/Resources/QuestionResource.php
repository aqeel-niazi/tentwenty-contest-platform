<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Question */
class QuestionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type->value,
            'text' => $this->text,
            'points' => $this->points,
            'order' => $this->order,
            'options' => QuestionOptionResource::collection($this->whenLoaded('options')),
        ];
    }
}
