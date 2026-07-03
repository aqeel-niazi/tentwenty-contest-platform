<?php

namespace App\Models;

use App\Enums\ContestCloseScheduleStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContestCloseSchedule extends Model
{
    protected $fillable = [
        'contest_id',
        'execute_at',
        'status',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'execute_at' => 'datetime',
            'completed_at' => 'datetime',
            'status' => ContestCloseScheduleStatus::class,
        ];
    }

    public function contest(): BelongsTo
    {
        return $this->belongsTo(Contest::class);
    }

    public function isDue(): bool
    {
        return $this->status === ContestCloseScheduleStatus::Pending
            && $this->execute_at->lte(now());
    }
}
