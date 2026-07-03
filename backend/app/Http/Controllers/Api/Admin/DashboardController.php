<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\NotificationType;
use App\Http\Controllers\Controller;
use App\Models\Contest;
use App\Models\ContestParticipation;
use App\Models\Notification;
use App\Models\Prize;
use App\Models\User;
use App\Services\MailConfigService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(private readonly MailConfigService $mailConfig) {}

    public function index(Request $request): JsonResponse
    {
        $mailReadiness = $this->mailConfig->readiness();
        $unreadMailAlarms = Notification::query()
            ->where('user_id', $request->user()->id)
            ->where('type', NotificationType::MailConfigMissing)
            ->whereNull('read_at')
            ->count();

        return response()->json([
            'data' => [
                'users_total' => User::query()->count(),
                'contests_total' => Contest::query()->count(),
                'contests_active' => Contest::query()->where('is_active', true)->count(),
                'contests_featured' => Contest::query()->where('is_featured', true)->count(),
                'participations_total' => ContestParticipation::query()->count(),
                'prizes_awarded' => Prize::query()->count(),
                'mail_ready' => $mailReadiness['ready'],
                'mail_issues' => $mailReadiness['issues'],
                'mail_alarm' => $this->mailConfig->needsMailAlarm(),
                'mail_alarm_unread' => $unreadMailAlarms,
            ],
        ]);
    }
}
