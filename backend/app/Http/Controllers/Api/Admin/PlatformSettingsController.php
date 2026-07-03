<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\MailConfigService;
use App\Services\PlatformSettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlatformSettingsController extends Controller
{
    public function __construct(
        private readonly PlatformSettingsService $platformSettings,
        private readonly MailConfigService $mailConfig,
    ) {}

    public function show(): JsonResponse
    {
        $settings = $this->platformSettings->get();
        $readiness = $this->mailConfig->readiness();

        return response()->json([
            'data' => [
                ...$this->mailConfig->publicSettings($settings),
                'mail_ready' => $readiness['ready'],
                'mail_issues' => $readiness['issues'],
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'system_notifications_enabled' => ['sometimes', 'boolean'],
            'email_notifications_enabled' => ['sometimes', 'boolean'],
            'mail_mailer' => ['nullable', 'string', 'max:50'],
            'mail_host' => ['nullable', 'string', 'max:255'],
            'mail_port' => ['nullable', 'integer', 'min:1', 'max:65535'],
            'mail_username' => ['nullable', 'string', 'max:255'],
            'mail_password' => ['nullable', 'string', 'max:255'],
            'mail_encryption' => ['nullable', 'string', 'max:20'],
            'mail_from_address' => ['nullable', 'email', 'max:255'],
            'mail_from_name' => ['nullable', 'string', 'max:255'],
        ]);

        $settings = $this->platformSettings->update($validated);
        $readiness = $this->mailConfig->readiness();

        return response()->json([
            'message' => 'Platform settings updated.',
            'data' => [
                ...$this->mailConfig->publicSettings($settings),
                'mail_ready' => $readiness['ready'],
                'mail_issues' => $readiness['issues'],
            ],
        ]);
    }
}
