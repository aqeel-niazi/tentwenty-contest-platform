<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contest_notification_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contest_id')->constrained()->cascadeOnDelete();
            $table->string('kind');
            $table->timestamp('execute_at');
            $table->string('status')->default('pending');
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'execute_at']);
            $table->index(['contest_id', 'kind', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contest_notification_schedules');
    }
};
