<?php

namespace App\Http\Controllers\Api;

use App\Enums\ParticipationStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\ParticipationResource;
use App\Http\Resources\PrizeResource;
use App\Models\ContestParticipation;
use App\Models\Prize;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserHistoryController extends Controller
{
    public function stats(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $joined = ContestParticipation::query()
            ->where('user_id', $userId)
            ->count();

        $won = Prize::query()
            ->where('user_id', $userId)
            ->count();

        $lost = ContestParticipation::query()
            ->where('user_id', $userId)
            ->where('status', ParticipationStatus::Submitted)
            ->whereDoesntHave('prize')
            ->whereHas('contest', function ($query) {
                $query->whereNotNull('closed_at')
                    ->orWhere('ends_at', '<=', now());
            })
            ->count();

        $pending = ContestParticipation::query()
            ->where('user_id', $userId)
            ->where('status', ParticipationStatus::Submitted)
            ->whereDoesntHave('prize')
            ->whereHas('contest', function ($query) {
                $query->whereNull('closed_at')
                    ->where('ends_at', '>', now());
            })
            ->count();

        return response()->json([
            'data' => [
                'joined' => $joined,
                'won' => $won,
                'lost' => $lost,
                'pending' => $pending,
            ],
        ]);
    }

    public function history(Request $request): JsonResponse
    {
        $participations = ContestParticipation::query()
            ->with(['contest', 'prize'])
            ->where('user_id', $request->user()->id)
            ->where('status', ParticipationStatus::Submitted)
            ->orderByDesc('submitted_at')
            ->paginate(15);

        return response()->json([
            'data' => ParticipationResource::collection($participations->items()),
            'meta' => [
                'current_page' => $participations->currentPage(),
                'last_page' => $participations->lastPage(),
                'per_page' => $participations->perPage(),
                'total' => $participations->total(),
            ],
        ]);
    }

    public function inProgress(Request $request): JsonResponse
    {
        $participations = ContestParticipation::query()
            ->with('contest')
            ->where('user_id', $request->user()->id)
            ->where('status', ParticipationStatus::InProgress)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => ParticipationResource::collection($participations),
        ]);
    }

    public function prizes(Request $request): JsonResponse
    {
        $prizes = $request->user()
            ->prizes()
            ->with(['contest', 'participation'])
            ->orderByDesc('awarded_at')
            ->paginate(15);

        return response()->json([
            'data' => PrizeResource::collection($prizes->items()),
            'meta' => [
                'current_page' => $prizes->currentPage(),
                'last_page' => $prizes->lastPage(),
                'per_page' => $prizes->perPage(),
                'total' => $prizes->total(),
            ],
        ]);
    }
}
