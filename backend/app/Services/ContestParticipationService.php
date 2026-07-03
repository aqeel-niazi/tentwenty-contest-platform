<?php

namespace App\Services;

use App\Enums\ParticipationStatus;
use App\Enums\QuestionType;
use App\Models\Contest;
use App\Models\ContestParticipation;
use App\Models\Prize;
use App\Models\Question;
use App\Models\User;
use App\Models\UserAnswer;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ContestParticipationService
{
    public function join(User $user, Contest $contest): ContestParticipation
    {
        if (! $contest->isOpen()) {
            throw ValidationException::withMessages([
                'contest' => ['This contest is not currently open for participation.'],
            ]);
        }

        if (! $user->canParticipateIn($contest)) {
            throw ValidationException::withMessages([
                'contest' => ['You do not have access to participate in this contest.'],
            ]);
        }

        $existing = ContestParticipation::query()
            ->where('user_id', $user->id)
            ->where('contest_id', $contest->id)
            ->first();

        if ($existing) {
            if ($existing->status === ParticipationStatus::Submitted) {
                throw ValidationException::withMessages([
                    'contest' => ['You have already completed this contest.'],
                ]);
            }

            return $existing->load('contest');
        }

        return ContestParticipation::query()->create([
            'user_id' => $user->id,
            'contest_id' => $contest->id,
            'status' => ParticipationStatus::InProgress,
        ])->load('contest');
    }

    /**
     * @param  array<int, array{question_id: int, option_ids: int[]}>  $answers
     */
    public function submit(ContestParticipation $participation, array $answers): ContestParticipation
    {
        if ($participation->status === ParticipationStatus::Submitted) {
            throw ValidationException::withMessages([
                'contest' => ['Answers have already been submitted for this contest.'],
            ]);
        }

        $contest = $participation->contest;

        if ($contest->closed_at !== null) {
            throw ValidationException::withMessages([
                'contest' => ['This contest has been closed.'],
            ]);
        }

        if (! $contest->isOpen() && ! $participation->created_at->lte($contest->ends_at)) {
            throw ValidationException::withMessages([
                'contest' => ['This contest is no longer accepting submissions.'],
            ]);
        }

        $questions = $contest->questions()->with('options')->get()->keyBy('id');

        if ($questions->isEmpty()) {
            throw ValidationException::withMessages([
                'contest' => ['This contest has no questions configured.'],
            ]);
        }

        $this->validateAnswers($questions, $answers);

        return DB::transaction(function () use ($participation, $answers, $questions) {
            $score = 0;
            $correctAnswersCount = 0;
            $submittedAt = now();

            foreach ($answers as $answer) {
                /** @var Question $question */
                $question = $questions->get($answer['question_id']);
                $selectedIds = collect($answer['option_ids'])->sort()->values()->all();
                $correctIds = $question->correctOptionIds();
                $isCorrect = $selectedIds === $correctIds;

                if ($isCorrect) {
                    $score += $question->points;
                    $correctAnswersCount++;
                }

                UserAnswer::query()->updateOrCreate(
                    [
                        'contest_participation_id' => $participation->id,
                        'question_id' => $question->id,
                    ],
                    [
                        'selected_option_ids' => $selectedIds,
                        'is_correct' => $isCorrect,
                    ],
                );
            }

            $participation->update([
                'score' => $score,
                'correct_answers_count' => $correctAnswersCount,
                'duration_seconds' => (int) $participation->created_at->diffInSeconds($submittedAt),
                'status' => ParticipationStatus::Submitted,
                'submitted_at' => $submittedAt,
            ]);

            app(PrizeAwardService::class)->awardForContest($participation->contest);

            return $participation->fresh(['contest', 'answers']);
        });
    }

    /**
     * @param  Collection<int, Question>  $questions
     * @param  array<int, array{question_id: int, option_ids: int[]}>  $answers
     */
    private function validateAnswers(Collection $questions, array $answers): void
    {
        $answeredQuestionIds = collect($answers)->pluck('question_id');

        if ($answeredQuestionIds->count() !== $questions->count()) {
            throw ValidationException::withMessages([
                'answers' => ['All contest questions must be answered before submission.'],
            ]);
        }

        if ($answeredQuestionIds->duplicates()->isNotEmpty()) {
            throw ValidationException::withMessages([
                'answers' => ['Duplicate answers were provided for the same question.'],
            ]);
        }

        foreach ($answers as $index => $answer) {
            $question = $questions->get($answer['question_id']);

            if (! $question) {
                throw ValidationException::withMessages([
                    "answers.{$index}.question_id" => ['Invalid question for this contest.'],
                ]);
            }

            $optionIds = collect($answer['option_ids'] ?? [])->unique()->values();
            $validOptionIds = $question->options->pluck('id');

            if ($optionIds->diff($validOptionIds)->isNotEmpty()) {
                throw ValidationException::withMessages([
                    "answers.{$index}.option_ids" => ['One or more selected options are invalid.'],
                ]);
            }

            $count = $optionIds->count();

            match ($question->type) {
                QuestionType::SingleSelect, QuestionType::TrueFalse => $count === 1
                    ?: throw ValidationException::withMessages([
                        "answers.{$index}.option_ids" => ['Exactly one option must be selected.'],
                    ]),
                QuestionType::MultiSelect => $count >= 1
                    ?: throw ValidationException::withMessages([
                        "answers.{$index}.option_ids" => ['At least one option must be selected.'],
                    ]),
            };
        }
    }
}
