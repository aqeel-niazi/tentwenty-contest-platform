<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\ContestAccessLevel;
use App\Enums\QuestionType;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminContestResource;
use App\Models\Contest;
use App\Models\Question;
use App\Models\QuestionOption;
use App\Services\ContestCloseSchedulerService;
use App\Services\ContestCloseService;
use App\Services\ContestNotificationSchedulerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ContestAdminController extends Controller
{
    public function __construct(
        private readonly ContestCloseSchedulerService $closeScheduler,
        private readonly ContestCloseService $closeService,
        private readonly ContestNotificationSchedulerService $notificationScheduler,
    ) {}
    public function index(Request $request): JsonResponse
    {
        $contests = Contest::query()
            ->withCount(['questions', 'participations'])
            ->orderByDesc('created_at')
            ->paginate($request->integer('per_page', 20));

        return response()->json([
            'data' => AdminContestResource::collection($contests->items()),
            'meta' => [
                'current_page' => $contests->currentPage(),
                'last_page' => $contests->lastPage(),
                'per_page' => $contests->perPage(),
                'total' => $contests->total(),
            ],
        ]);
    }

    public function show(Contest $contest): JsonResponse
    {
        $contest->load(['questions.options', 'prize.user'])->loadCount(['questions', 'participations']);

        return response()->json(['data' => new AdminContestResource($contest)]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateContest($request);

        $contest = DB::transaction(function () use ($validated) {
            $contest = Contest::query()->create($this->contestAttributes($validated));

            if (! empty($validated['questions'])) {
                $this->syncQuestions($contest, $validated['questions']);
            }

            return $contest;
        });

        $this->closeScheduler->sync($contest->fresh());
        $this->notificationScheduler->onContestCreated($contest->fresh());

        $contest->load(['questions.options'])->loadCount('questions');

        return response()->json([
            'message' => 'Contest created successfully.',
            'data' => new AdminContestResource($contest),
        ], 201);
    }

    public function update(Request $request, Contest $contest): JsonResponse
    {
        $validated = $this->validateContest($request, partial: true);
        $attributes = $this->contestAttributes($validated, onlyPresent: true);
        $attributes = $this->applyReopenIfRescheduled($contest, $attributes);
        $contest->update($attributes);

        $this->closeScheduler->sync($contest->fresh());
        $this->notificationScheduler->sync($contest->fresh());

        $contest->load(['questions.options'])->loadCount('questions');

        return response()->json([
            'message' => 'Contest updated successfully.',
            'data' => new AdminContestResource($contest),
        ]);
    }

    public function destroy(Contest $contest): JsonResponse
    {
        $this->closeScheduler->cancelPending($contest);
        $this->notificationScheduler->cancelPending($contest);
        $contest->delete();

        return response()->json(['message' => 'Contest deleted successfully.']);
    }

    public function close(Contest $contest): JsonResponse
    {
        if ($contest->closed_at !== null) {
            return response()->json(['message' => 'Contest is already closed.'], 422);
        }

        $this->closeScheduler->cancelPending($contest);
        $this->notificationScheduler->cancelPending($contest);
        $this->closeService->closeContest($contest->fresh());

        $contest->refresh()
            ->load(['questions.options', 'prize.user'])
            ->loadCount(['questions', 'participations']);

        return response()->json([
            'message' => 'Contest closed. New entries are blocked and the prize was awarded to the top-ranked participant.',
            'data' => new AdminContestResource($contest),
        ]);
    }

    private function validateContest(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'name' => [$required, 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'access_level' => [$required, Rule::enum(ContestAccessLevel::class)],
            'starts_at' => [$required, 'date'],
            'ends_at' => [$required, 'date', 'after:starts_at'],
            'prize_title' => [$required, 'string', 'max:255'],
            'prize_description' => ['nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
            'is_featured' => ['sometimes', 'boolean'],
            'display_weight' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'questions' => ['sometimes', 'array'],
            'questions.*.type' => ['required_with:questions', Rule::enum(QuestionType::class)],
            'questions.*.text' => ['required_with:questions', 'string'],
            'questions.*.points' => ['sometimes', 'integer', 'min:1'],
            'questions.*.options' => ['required_with:questions', 'array', 'min:2'],
            'questions.*.options.*.text' => ['required', 'string'],
            'questions.*.options.*.is_correct' => ['required', 'boolean'],
        ]);
    }

    private function contestAttributes(array $validated, bool $onlyPresent = false): array
    {
        $fields = [
            'name', 'description', 'access_level', 'starts_at', 'ends_at',
            'prize_title', 'prize_description', 'is_active', 'is_featured', 'display_weight',
        ];

        $attributes = [];
        foreach ($fields as $field) {
            if (array_key_exists($field, $validated)) {
                $attributes[$field] = $validated[$field];
            } elseif (! $onlyPresent) {
                if (in_array($field, ['is_active'], true)) {
                    $attributes[$field] = true;
                } elseif (in_array($field, ['is_featured'], true)) {
                    $attributes[$field] = false;
                } elseif ($field === 'display_weight') {
                    $attributes[$field] = 1;
                }
            }
        }

        return $attributes;
    }

    /**
     * Allow admins to reopen a contest by rescheduling it after an automatic close.
     */
    private function applyReopenIfRescheduled(Contest $contest, array $attributes): array
    {
        if ($contest->closed_at === null) {
            return $attributes;
        }

        $isActive = $attributes['is_active'] ?? $contest->is_active;
        $endsAt = isset($attributes['ends_at'])
            ? Carbon::parse($attributes['ends_at'])
            : $contest->ends_at;

        if ($isActive && $endsAt->isFuture()) {
            $attributes['closed_at'] = null;
        }

        return $attributes;
    }

    private function syncQuestions(Contest $contest, array $questions): void
    {
        foreach ($questions as $questionIndex => $questionData) {
            $question = Question::query()->create([
                'contest_id' => $contest->id,
                'type' => $questionData['type'],
                'text' => $questionData['text'],
                'points' => $questionData['points'] ?? 1,
                'order' => $questionIndex + 1,
            ]);

            foreach ($questionData['options'] as $optionIndex => $optionData) {
                QuestionOption::query()->create([
                    'question_id' => $question->id,
                    'text' => $optionData['text'],
                    'is_correct' => $optionData['is_correct'],
                    'order' => $optionIndex + 1,
                ]);
            }
        }
    }
}
