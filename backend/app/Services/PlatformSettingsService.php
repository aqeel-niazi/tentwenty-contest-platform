<?php

namespace App\Services;

use App\Models\PlatformSetting;

class PlatformSettingsService
{
    public function get(): PlatformSetting
    {
        return PlatformSetting::query()->firstOrCreate([], [
            'system_notifications_enabled' => true,
            'email_notifications_enabled' => false,
        ]);
    }

    public function update(array $attributes): PlatformSetting
    {
        $settings = $this->get();

        if (array_key_exists('mail_password', $attributes) && blank($attributes['mail_password'])) {
            unset($attributes['mail_password']);
        }

        $settings->update($attributes);

        return $settings->fresh();
    }
}
