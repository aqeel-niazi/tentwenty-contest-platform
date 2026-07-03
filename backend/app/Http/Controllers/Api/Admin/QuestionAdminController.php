<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\QuestionType;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminQuestionResource;
use App\Models\Contest;
use App\Models\Question;
use App\Models\QuestionOption;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class QuestionAdminController extends Controller
{
    public function index(Contest $contest): JsonResponse
    {
        $questions = $contest->questions()->with('options')->get();

        return response()->json(['data' => AdminQuestionResource::collection($questions)]);
    }

    public function store(Request $request, Contest $contest): JsonResponse
    {
        $validated = $this->validateQuestion($request);

        $order = ($contest->questions()->max('order') ?? 0) + 1;

        $question = DB::transaction(function () use ($contest, $validated, $order) {
            $question = Question::query()->create([
                'contest_id' => $contest->id,
                'type' => $validated['type'],
                'text' => $validated['text'],
                'points' => $validated['points'] ?? 1,
                'order' => $order,
            ]);

            foreach ($validated['options'] as $index => $option) {
                QuestionOption::query()->create([
                    'question_id' => $question->id,
                    'text' => $option['text'],
                    'is_correct' => $option['is_correct'],
                    'order' => $index + 1,
                ]);
            }

            return $question;
        });

        $question->load('options');

        return response()->json([
            'message' => 'Question added successfully.',
            'data' => new AdminQuestionResource($question),
        ], 201);
    }

    public function update(Request $request, Contest $contest, Question $question): JsonResponse
    {
        abort_if($question->contest_id !== $contest->id, 404);

        $validated = $this->validateQuestion($request, partial: true);

        DB::transaction(function () use ($question, $validated) {
            $question->update(array_filter([
                'type' => $validated['type'] ?? null,
                'text' => $validated['text'] ?? null,
                'points' => $validated['points'] ?? null,
                'order' => $validated['order'] ?? null,
            ], fn ($v) => $v !== null));

            if (isset($validated['options'])) {
                $question->options()->delete();
                foreach ($validated['options'] as $index => $option) {
                    QuestionOption::query()->create([
                        'question_id' => $question->id,
                        'text' => $option['text'],
                        'is_correct' => $option['is_correct'],
                        'order' => $index + 1,
                    ]);
                }
            }
        });

        $question->load('options');

        return response()->json([
            'message' => 'Question updated successfully.',
            'data' => new AdminQuestionResource($question),
        ]);
    }

    public function destroy(Contest $contest, Question $question): JsonResponse
    {
        abort_if($question->contest_id !== $contest->id, 404);
        $question->delete();

        return response()->json(['message' => 'Question deleted successfully.']);
    }

    public function reorder(Request $request, Contest $contest): JsonResponse
    {
        $validated = $request->validate([
            'question_ids' => ['required', 'array', 'min:1'],
            'question_ids.*' => ['integer', 'exists:questions,id'],
        ]);

        foreach ($validated['question_ids'] as $index => $questionId) {
            Question::query()
                ->where('contest_id', $contest->id)
                ->where('id', $questionId)
                ->update(['order' => $index + 1]);
        }

        $questions = $contest->questions()->with('options')->get();

        return response()->json([
            'message' => 'Questions reordered successfully.',
            'data' => AdminQuestionResource::collection($questions),
        ]);
    }

    private function validateQuestion(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'type' => [$required, Rule::enum(QuestionType::class)],
            'text' => [$required, 'string'],
            'points' => ['sometimes', 'integer', 'min:1'],
            'order' => ['sometimes', 'integer', 'min:1'],
            'options' => [$partial ? 'sometimes' : 'required', 'array', 'min:2'],
            'options.*.text' => ['required_with:options', 'string'],
            'options.*.is_correct' => ['required_with:options', 'boolean'],
        ]);
    }
}
