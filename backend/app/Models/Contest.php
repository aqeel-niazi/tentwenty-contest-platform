<?php

namespace App\Models;

use App\Enums\ContestAccessLevel;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Contest extends Model
{
    protected $fillable = [
        'name',
        'description',
        'access_level',
        'starts_at',
        'ends_at',
        'closed_at',
        'prize_title',
        'prize_description',
        'is_active',
        'is_featured',
        'display_weight',
    ];

    protected function casts(): array
    {
        return [
            'access_level' => ContestAccessLevel::class,
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'closed_at' => 'datetime',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
        ];
    }

    public function questions(): HasMany
    {
        return $this->hasMany(Question::class)->orderBy('order');
    }

    public function participations(): HasMany
    {
        return $this->hasMany(ContestParticipation::class);
    }

    public function prize(): HasOne
    {
        return $this->hasOne(Prize::class);
    }

    public function notificationSchedules(): HasMany
    {
        return $this->hasMany(ContestNotificationSchedule::class);
    }

    public function isOpen(): bool
    {
        if ($this->closed_at !== null || ! $this->is_active) {
            return false;
        }

        $now = now();

        return $this->starts_at->lte($now)
            && $this->ends_at->gte($now);
    }

    public function hasEnded(): bool
    {
        return $this->closed_at !== null || $this->ends_at->isPast();
    }
}
