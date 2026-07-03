<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ContestResource;
use App\Models\Contest;
use App\Services\ContestAccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class ContestController extends Controller
{
    public function __construct(private readonly ContestAccessService $accessService) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user('sanctum');

        $query = $this->accessService->visibleContestsQuery($user)
            ->withCount('questions')
            ->when($user, function ($builder) use ($user) {
                $builder->with(['participations' => fn ($q) => $q->where('user_id', $user->id)]);
            });

        $this->accessService->applyDisplayOrdering($query, $request);

        $contests = $query->paginate(15);

        $contests->getCollection()->transform(function (Contest $contest) use ($user) {
            $contest->can_participate = $user?->canParticipateIn($contest) ?? false;

            return $contest;
        });

        return response()->json([
            'data' => ContestResource::collection($contests->items()),
            'meta' => [
                'current_page' => $contests->currentPage(),
                'last_page' => $contests->lastPage(),
                'per_page' => $contests->perPage(),
                'total' => $contests->total(),
            ],
        ]);
    }

    public function show(Request $request, Contest $contest): JsonResponse
    {
        $user = $request->user('sanctum');

        if (! $this->accessService->canViewContest($user, $contest)) {
            throw new NotFoundHttpException('Contest not found.');
        }

        $contest->loadCount('questions');

        if ($user) {
            $contest->load(['participations' => fn ($q) => $q->where('user_id', $user->id)]);
        }

        $contest->can_participate = $user?->canParticipateIn($contest) ?? false;

        return response()->json([
            'data' => new ContestResource($contest),
        ]);
    }
}
