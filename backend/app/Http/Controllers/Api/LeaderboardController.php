<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\LeaderboardEntryResource;
use App\Models\Contest;
use App\Models\ContestParticipation;
use App\Models\Prize;
use App\Services\ContestAccessService;
use App\Services\ContestParticipationRankingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class LeaderboardController extends Controller
{
    public function __construct(
        private readonly ContestAccessService $accessService,
        private readonly ContestParticipationRankingService $rankingService,
    ) {}

    public function show(Request $request, Contest $contest): JsonResponse
    {
        $user = $request->user('sanctum');

        if (! $this->accessService->canViewContest($user, $contest)) {
            throw new NotFoundHttpException('Contest not found.');
        }

        $winnerParticipationId = Prize::query()
            ->where('contest_id', $contest->id)
            ->value('contest_participation_id');

        $entries = $this->rankingService
            ->rankedSubmissionsQuery($contest->id)
            ->with('user:id,name')
            ->limit(100)
            ->get()
            ->values()
            ->map(function (ContestParticipation $entry, int $index) use ($winnerParticipationId) {
                $entry->rank = $index + 1;
                $entry->is_winner = $entry->id === $winnerParticipationId;

                return $entry;
            });

        return response()->json([
            'contest_id' => $contest->id,
            'data' => LeaderboardEntryResource::collection($entries),
        ]);
    }
}
