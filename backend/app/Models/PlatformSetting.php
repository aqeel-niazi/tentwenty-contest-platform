<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlatformSetting extends Model
{
    protected $fillable = [
        'system_notifications_enabled',
        'email_notifications_enabled',
        'mail_mailer',
        'mail_host',
        'mail_port',
        'mail_username',
        'mail_password',
        'mail_encryption',
        'mail_from_address',
        'mail_from_name',
    ];

    protected function casts(): array
    {
        return [
            'system_notifications_enabled' => 'boolean',
            'email_notifications_enabled' => 'boolean',
            'mail_password' => 'encrypted',
        ];
    }
}
