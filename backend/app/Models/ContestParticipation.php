<?php

namespace App\Models;

use App\Enums\ParticipationStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ContestParticipation extends Model
{
    protected $fillable = [
        'user_id',
        'contest_id',
        'score',
        'correct_answers_count',
        'duration_seconds',
        'status',
        'submitted_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => ParticipationStatus::class,
            'submitted_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function contest(): BelongsTo
    {
        return $this->belongsTo(Contest::class);
    }

    public function answers(): HasMany
    {
        return $this->hasMany(UserAnswer::class);
    }

    public function prize(): HasOne
    {
        return $this->hasOne(Prize::class, 'contest_participation_id');
    }
}
