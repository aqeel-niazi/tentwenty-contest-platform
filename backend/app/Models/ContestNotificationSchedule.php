<?php

namespace App\Models;

use App\Enums\ContestNotificationKind;
use App\Enums\NotificationScheduleStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContestNotificationSchedule extends Model
{
    protected $fillable = [
        'contest_id',
        'kind',
        'execute_at',
        'status',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'kind' => ContestNotificationKind::class,
            'execute_at' => 'datetime',
            'status' => NotificationScheduleStatus::class,
            'completed_at' => 'datetime',
        ];
    }

    public function contest(): BelongsTo
    {
        return $this->belongsTo(Contest::class);
    }
}
