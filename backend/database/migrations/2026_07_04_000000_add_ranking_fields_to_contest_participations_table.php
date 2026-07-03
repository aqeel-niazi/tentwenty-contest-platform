<?php

use App\Enums\ParticipationStatus;
use App\Models\ContestParticipation;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('contest_participations', function (Blueprint $table) {
            $table->unsignedSmallInteger('correct_answers_count')->default(0)->after('score');
            $table->unsignedInteger('duration_seconds')->nullable()->after('correct_answers_count');
        });

        ContestParticipation::query()
            ->where('status', ParticipationStatus::Submitted)
            ->whereNotNull('submitted_at')
            ->with('answers')
            ->chunkById(100, function ($participations) {
                foreach ($participations as $participation) {
                    $participation->update([
                        'correct_answers_count' => $participation->answers->where('is_correct', true)->count(),
                        'duration_seconds' => (int) $participation->created_at->diffInSeconds($participation->submitted_at),
                    ]);
                }
            });
    }

    public function down(): void
    {
        Schema::table('contest_participations', function (Blueprint $table) {
            $table->dropColumn(['correct_answers_count', 'duration_seconds']);
        });
    }
};
