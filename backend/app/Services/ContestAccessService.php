<?php

namespace App\Services;

use App\Enums\ContestAccessLevel;
use App\Models\Contest;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class ContestAccessService
{
    public function visibleContestsQuery(?User $user): Builder
    {
        $query = Contest::query()->where('is_active', true);

        if (! $user) {
            return $query;
        }

        if ($user->role->canAccessAllContests()) {
            return $query;
        }

        return $query->where('access_level', ContestAccessLevel::Normal);
    }

    public function applyDisplayOrdering(Builder $query, Request $request): Builder
    {
        $shuffle = $request->boolean('shuffle', true);

        if ($shuffle) {
            return $query
                ->orderByDesc('is_featured')
                ->orderByRaw('(RANDOM() * display_weight) DESC');
        }

        return $query
            ->orderByDesc('is_featured')
            ->orderByDesc('display_weight')
            ->orderByDesc('starts_at');
    }

    public function canViewContest(?User $user, Contest $contest): bool
    {
        if (! $contest->is_active) {
            return false;
        }

        if (! $user) {
            return true;
        }

        if ($user->role->canAccessAllContests()) {
            return true;
        }

        return $contest->access_level === ContestAccessLevel::Normal;
    }
}
