<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contests', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('access_level');
            $table->timestamp('starts_at');
            $table->timestamp('ends_at');
            $table->string('prize_title');
            $table->text('prize_description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['access_level', 'is_active']);
            $table->index(['starts_at', 'ends_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contests');
    }
};
