<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class AdminUserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role->value,
            'is_super_admin' => $this->isSuperAdmin(),
            'permissions' => $this->when(
                $this->relationLoaded('permissions'),
                fn () => $this->permissions->pluck('slug'),
            ),
            'participations_count' => $this->whenCounted('participations'),
            'prizes_count' => $this->whenCounted('prizes'),
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}
