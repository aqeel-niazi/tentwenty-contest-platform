<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\ParticipationStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminPrizeResource;
use App\Models\Contest;
use App\Models\ContestParticipation;
use App\Models\Prize;
use App\Services\PrizeAwardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class PrizeAdminController extends Controller
{
    public function __construct(private readonly PrizeAwardService $prizeAwardService) {}

    public function index(Request $request): JsonResponse
    {
        $prizes = Prize::query()
            ->with(['user', 'contest', 'participation'])
            ->orderByDesc('awarded_at')
            ->paginate($request->integer('per_page', 20));

        return response()->json([
            'data' => AdminPrizeResource::collection($prizes->items()),
            'meta' => [
                'current_page' => $prizes->currentPage(),
                'last_page' => $prizes->lastPage(),
                'per_page' => $prizes->perPage(),
                'total' => $prizes->total(),
            ],
        ]);
    }

    public function update(Request $request, Prize $prize): JsonResponse
    {
        $validated = $request->validate([
            'prize_title' => ['sometimes', 'string', 'max:255'],
            'prize_description' => ['nullable', 'string'],
        ]);

        $prize->update($validated);

        if (isset($validated['prize_title']) || array_key_exists('prize_description', $validated)) {
            Contest::query()
                ->where('id', $prize->contest_id)
                ->update([
                    'prize_title' => $validated['prize_title'] ?? $prize->prize_title,
                    'prize_description' => $validated['prize_description'] ?? $prize->prize_description,
                ]);
        }

        $prize->load(['user', 'contest', 'participation']);

        return response()->json([
            'message' => 'Prize updated successfully.',
            'data' => new AdminPrizeResource($prize),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'contest_id' => ['required', 'exists:contests,id'],
            'user_id' => ['required', 'exists:users,id'],
            'prize_title' => ['required', 'string', 'max:255'],
            'prize_description' => ['nullable', 'string'],
        ]);

        $participation = ContestParticipation::query()
            ->where('contest_id', $validated['contest_id'])
            ->where('user_id', $validated['user_id'])
            ->where('status', ParticipationStatus::Submitted)
            ->first();

        if (! $participation) {
            throw ValidationException::withMessages([
                'user_id' => ['User must have a submitted participation for this contest.'],
            ]);
        }

        $prize = Prize::query()->updateOrCreate(
            ['contest_id' => $validated['contest_id']],
            [
                'user_id' => $validated['user_id'],
                'contest_participation_id' => $participation->id,
                'prize_title' => $validated['prize_title'],
                'prize_description' => $validated['prize_description'] ?? null,
                'winning_score' => $participation->score,
                'awarded_at' => now(),
            ],
        );

        $prize->load(['user', 'contest', 'participation']);

        return response()->json([
            'message' => 'Prize awarded successfully.',
            'data' => new AdminPrizeResource($prize),
        ], 201);
    }

    public function destroy(Prize $prize): JsonResponse
    {
        $prize->delete();

        return response()->json(['message' => 'Prize revoked successfully.']);
    }

    public function recalculate(Contest $contest): JsonResponse
    {
        $prize = $this->prizeAwardService->awardForContest($contest);

        if (! $prize) {
            return response()->json([
                'message' => 'No eligible winner found for automatic prize award.',
                'data' => null,
            ]);
        }

        $prize->load(['user', 'contest', 'participation']);

        return response()->json([
            'message' => 'Prize recalculated from leaderboard.',
            'data' => new AdminPrizeResource($prize),
        ]);
    }
}
