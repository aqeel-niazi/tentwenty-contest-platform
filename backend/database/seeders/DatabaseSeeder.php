<?php

namespace Database\Seeders;

use App\Enums\ContestAccessLevel;
use App\Enums\QuestionType;
use App\Enums\UserRole;
use App\Models\Contest;
use App\Models\Question;
use App\Models\QuestionOption;
use App\Models\User;
use App\Services\ContestCloseSchedulerService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(PermissionSeeder::class);

        User::query()->create([
            'name' => 'Admin User',
            'email' => 'admin@contest.test',
            'password' => Hash::make('password'),
            'role' => UserRole::Admin,
            'is_super_admin' => true,
        ]);

        User::query()->create([
            'name' => 'VIP User',
            'email' => 'vip@contest.test',
            'password' => Hash::make('password'),
            'role' => UserRole::Vip,
        ]);

        User::query()->create([
            'name' => 'Normal User',
            'email' => 'user@contest.test',
            'password' => Hash::make('password'),
            'role' => UserRole::Normal,
        ]);

        $this->seedContest(
            name: 'General Knowledge Challenge',
            accessLevel: ContestAccessLevel::Normal,
            prizeTitle: 'Gift Card $100',
        );

        $this->seedContest(
            name: 'VIP Exclusive Tech Quiz',
            accessLevel: ContestAccessLevel::Vip,
            prizeTitle: 'Premium Gadget Bundle',
        );
    }

    private function seedContest(string $name, ContestAccessLevel $accessLevel, string $prizeTitle): void
    {
        $contest = Contest::query()->create([
            'name' => $name,
            'description' => "Participate in the {$name} and test your skills.",
            'access_level' => $accessLevel,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addMonth(),
            'prize_title' => $prizeTitle,
            'prize_description' => 'Awarded to the participant with the most correct answers; ties broken by fastest completion.',
            'is_active' => true,
            'is_featured' => $accessLevel === ContestAccessLevel::Normal,
            'display_weight' => $accessLevel === ContestAccessLevel::Vip ? 3 : 5,
        ]);

        $singleSelect = Question::query()->create([
            'contest_id' => $contest->id,
            'type' => QuestionType::SingleSelect,
            'text' => 'What is the capital of France?',
            'points' => 2,
            'order' => 1,
        ]);

        foreach ([
            ['Paris', true],
            ['London', false],
            ['Berlin', false],
            ['Madrid', false],
        ] as $index => [$text, $isCorrect]) {
            QuestionOption::query()->create([
                'question_id' => $singleSelect->id,
                'text' => $text,
                'is_correct' => $isCorrect,
                'order' => $index + 1,
            ]);
        }

        $multiSelect = Question::query()->create([
            'contest_id' => $contest->id,
            'type' => QuestionType::MultiSelect,
            'text' => 'Which of the following are programming languages?',
            'points' => 3,
            'order' => 2,
        ]);

        foreach ([
            ['PHP', true],
            ['Python', true],
            ['HTML', false],
            ['JavaScript', true],
        ] as $index => [$text, $isCorrect]) {
            QuestionOption::query()->create([
                'question_id' => $multiSelect->id,
                'text' => $text,
                'is_correct' => $isCorrect,
                'order' => $index + 1,
            ]);
        }

        $trueFalse = Question::query()->create([
            'contest_id' => $contest->id,
            'type' => QuestionType::TrueFalse,
            'text' => 'The Earth revolves around the Sun.',
            'points' => 1,
            'order' => 3,
        ]);

        foreach ([
            ['True', true],
            ['False', false],
        ] as $index => [$text, $isCorrect]) {
            QuestionOption::query()->create([
                'question_id' => $trueFalse->id,
                'text' => $text,
                'is_correct' => $isCorrect,
                'order' => $index + 1,
            ]);
        }

        app(ContestCloseSchedulerService::class)->sync($contest->fresh());
    }
}
