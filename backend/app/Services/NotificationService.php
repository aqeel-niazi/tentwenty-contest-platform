<?php

namespace App\Services;

use App\Enums\NotificationType;
use App\Enums\UserRole;
use App\Mail\ContestNotificationMail;
use App\Models\Contest;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class NotificationService
{
    public function __construct(
        private readonly PlatformSettingsService $platformSettings,
        private readonly MailConfigService $mailConfig,
    ) {}

    public function notifyUser(
        User $user,
        NotificationType $type,
        string $title,
        string $body,
        ?Contest $contest = null,
        ?array $data = null,
    ): void {
        $settings = $this->platformSettings->get();

        if ($settings->system_notifications_enabled) {
            Notification::query()->create([
                'user_id' => $user->id,
                'contest_id' => $contest?->id,
                'type' => $type,
                'title' => $title,
                'body' => $body,
                'data' => $data,
            ]);
        }

        if (! $settings->email_notifications_enabled) {
            return;
        }

        if (! $this->mailConfig->canSendEmail()) {
            $this->alertAdminsMailConfigMissing();

            return;
        }

        try {
            $this->mailConfig->applyRuntimeConfig();
            Mail::to($user->email)->send(new ContestNotificationMail($title, $body, $contest?->name));
        } catch (\Throwable $exception) {
            Log::warning('Failed to send notification email', [
                'user_id' => $user->id,
                'type' => $type->value,
                'error' => $exception->getMessage(),
            ]);
        }
    }

    public function notifyUsers(
        Collection $users,
        NotificationType $type,
        string $title,
        string $body,
        ?Contest $contest = null,
        ?array $data = null,
    ): void {
        foreach ($users as $user) {
            $this->notifyUser($user, $type, $title, $body, $contest, $data);
        }
    }

    public function notifyAdmins(
        NotificationType $type,
        string $title,
        string $body,
        ?Contest $contest = null,
        ?array $data = null,
    ): void {
        $admins = User::query()->where('role', UserRole::Admin)->get();
        $this->notifyUsers($admins, $type, $title, $body, $contest, $data);
    }

    public function alertAdminsMailConfigMissing(): void
    {
        $settings = $this->platformSettings->get();

        if (! $settings->system_notifications_enabled) {
            return;
        }

        $issues = $this->mailConfig->credentialIssues();
        $body = $settings->email_notifications_enabled
            ? 'Email notifications are enabled but mail is not fully configured: '.implode(' ', $issues)
            : 'Email notifications are disabled in platform settings.';

        $admins = User::query()->where('role', UserRole::Admin)->get();

        foreach ($admins as $admin) {
            $exists = Notification::query()
                ->where('user_id', $admin->id)
                ->where('type', NotificationType::MailConfigMissing)
                ->whereNull('read_at')
                ->exists();

            if ($exists) {
                continue;
            }

            Notification::query()->create([
                'user_id' => $admin->id,
                'contest_id' => null,
                'type' => NotificationType::MailConfigMissing,
                'title' => 'Email delivery not configured',
                'body' => $body,
                'data' => ['issues' => $issues],
            ]);
        }
    }
}
