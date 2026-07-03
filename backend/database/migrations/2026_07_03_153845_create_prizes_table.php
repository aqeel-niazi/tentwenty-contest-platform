<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('prizes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('contest_id')->constrained()->cascadeOnDelete();
            $table->foreignId('contest_participation_id')->constrained()->cascadeOnDelete();
            $table->string('prize_title');
            $table->text('prize_description')->nullable();
            $table->unsignedInteger('winning_score');
            $table->timestamp('awarded_at');
            $table->timestamps();

            $table->unique('contest_id');
            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prizes');
    }
};
