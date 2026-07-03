<?php

namespace App\Services;

use App\Models\PlatformSetting;
use Illuminate\Support\Facades\Config;

class MailConfigService
{
    public function __construct(private readonly PlatformSettingsService $platformSettings) {}

    public function isEmailEnabled(): bool
    {
        return $this->platformSettings->get()->email_notifications_enabled;
    }

    /**
     * @return array{ready: bool, issues: string[]}
     */
    public function readiness(): array
    {
        if (! $this->isEmailEnabled()) {
            return ['ready' => false, 'issues' => ['Email notifications are disabled in platform settings.']];
        }

        $issues = $this->credentialIssues();

        return [
            'ready' => $issues === [],
            'issues' => $issues,
        ];
    }

    /**
     * @return string[]
     */
    public function credentialIssues(): array
    {
        $config = $this->resolvedConfig();
        $issues = [];

        if (blank($config['from_address'])) {
            $issues[] = 'MAIL_FROM_ADDRESS is not configured.';
        }

        $mailer = $config['mailer'] ?? 'smtp';

        if ($mailer === 'log') {
            return $issues;
        }

        if (blank($config['host'])) {
            $issues[] = 'MAIL_HOST is not configured.';
        }

        if (blank($config['port'])) {
            $issues[] = 'MAIL_PORT is not configured.';
        }

        if ($mailer === 'smtp' && blank($config['username'])) {
            $issues[] = 'MAIL_USERNAME is not configured.';
        }

        if ($mailer === 'smtp' && blank($config['password'])) {
            $issues[] = 'MAIL_PASSWORD is not configured.';
        }

        return $issues;
    }

    public function canSendEmail(): bool
    {
        $readiness = $this->readiness();

        return $readiness['ready'];
    }

    public function needsMailAlarm(): bool
    {
        if (! $this->isEmailEnabled()) {
            return false;
        }

        return $this->credentialIssues() !== [];
    }

    public function applyRuntimeConfig(): void
    {
        $config = $this->resolvedConfig();

        Config::set('mail.default', $config['mailer']);
        Config::set('mail.mailers.smtp.host', $config['host']);
        Config::set('mail.mailers.smtp.port', $config['port']);
        Config::set('mail.mailers.smtp.username', $config['username']);
        Config::set('mail.mailers.smtp.password', $config['password']);
        Config::set('mail.mailers.smtp.encryption', $config['encryption']);
        Config::set('mail.from.address', $config['from_address']);
        Config::set('mail.from.name', $config['from_name']);
    }

    /**
     * @return array{
     *     mailer: string,
     *     host: ?string,
     *     port: ?int,
     *     username: ?string,
     *     password: ?string,
     *     encryption: ?string,
     *     from_address: ?string,
     *     from_name: ?string
     * }
     */
    public function resolvedConfig(): array
    {
        $settings = $this->platformSettings->get();

        return [
            'mailer' => $settings->mail_mailer ?: env('MAIL_MAILER', 'log'),
            'host' => $settings->mail_host ?: env('MAIL_HOST'),
            'port' => $settings->mail_port ?: (env('MAIL_PORT') ? (int) env('MAIL_PORT') : null),
            'username' => $settings->mail_username ?: env('MAIL_USERNAME'),
            'password' => $settings->mail_password ?: env('MAIL_PASSWORD'),
            'encryption' => $settings->mail_encryption ?: env('MAIL_ENCRYPTION'),
            'from_address' => $settings->mail_from_address ?: env('MAIL_FROM_ADDRESS'),
            'from_name' => $settings->mail_from_name ?: env('MAIL_FROM_NAME', config('app.name')),
        ];
    }

    public function publicSettings(PlatformSetting $settings): array
    {
        $config = $this->resolvedConfig();

        return [
            'system_notifications_enabled' => $settings->system_notifications_enabled,
            'email_notifications_enabled' => $settings->email_notifications_enabled,
            'mail_mailer' => $config['mailer'],
            'mail_host' => $config['host'],
            'mail_port' => $config['port'],
            'mail_username' => $config['username'],
            'mail_encryption' => $config['encryption'],
            'mail_from_address' => $config['from_address'],
            'mail_from_name' => $config['from_name'],
            'mail_password_set' => filled($settings->mail_password) || filled(env('MAIL_PASSWORD')),
        ];
    }
}
