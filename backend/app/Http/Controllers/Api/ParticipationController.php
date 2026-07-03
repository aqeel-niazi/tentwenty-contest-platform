<?php

namespace App\Http\Controllers\Api;

use App\Enums\ParticipationStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\ParticipationResource;
use App\Http\Resources\QuestionResource;
use App\Models\Contest;
use App\Models\ContestParticipation;
use App\Services\ContestAccessService;
use App\Services\ContestParticipationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class ParticipationController extends Controller
{
    public function __construct(
        private readonly ContestAccessService $accessService,
        private readonly ContestParticipationService $participationService,
    ) {}

    public function join(Request $request, Contest $contest): JsonResponse
    {
        if (! $this->accessService->canViewContest($request->user(), $contest)) {
            throw new NotFoundHttpException('Contest not found.');
        }

        $participation = $this->participationService->join($request->user(), $contest);

        return response()->json([
            'message' => 'Successfully joined the contest.',
            'data' => new ParticipationResource($participation),
        ], 201);
    }

    public function questions(Request $request, Contest $contest): JsonResponse
    {
        if (! $this->accessService->canViewContest($request->user(), $contest)) {
            throw new NotFoundHttpException('Contest not found.');
        }

        $participation = ContestParticipation::query()
            ->where('user_id', $request->user()->id)
            ->where('contest_id', $contest->id)
            ->where('status', ParticipationStatus::InProgress)
            ->firstOrFail();

        $questions = $contest->questions()->with('options')->get();

        return response()->json([
            'participation_id' => $participation->id,
            'started_at' => $participation->created_at->toIso8601String(),
            'data' => QuestionResource::collection($questions),
        ]);
    }

    public function submit(Request $request, Contest $contest): JsonResponse
    {
        if (! $this->accessService->canViewContest($request->user(), $contest)) {
            throw new NotFoundHttpException('Contest not found.');
        }

        $validated = $request->validate([
            'answers' => ['required', 'array', 'min:1'],
            'answers.*.question_id' => ['required', 'integer'],
            'answers.*.option_ids' => ['required', 'array', 'min:1'],
            'answers.*.option_ids.*' => ['integer'],
        ]);

        $participation = ContestParticipation::query()
            ->where('user_id', $request->user()->id)
            ->where('contest_id', $contest->id)
            ->where('status', ParticipationStatus::InProgress)
            ->firstOrFail();

        $participation->load('contest');

        $normalizedAnswers = collect($validated['answers'])->map(fn (array $answer) => [
            'question_id' => (int) $answer['question_id'],
            'option_ids' => collect($answer['option_ids'])->map(fn ($id) => (int) $id)->all(),
        ])->all();

        $result = $this->participationService->submit($participation, $normalizedAnswers);

        return response()->json([
            'message' => 'Contest submitted successfully.',
            'data' => new ParticipationResource($result),
        ]);
    }
}
