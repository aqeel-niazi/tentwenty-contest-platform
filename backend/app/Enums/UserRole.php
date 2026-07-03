<?php

namespace App\Enums;

enum UserRole: string
{
    case Admin = 'admin';
    case Vip = 'vip';
    case Normal = 'normal';

    public function canAccessVipContests(): bool
    {
        return in_array($this, [self::Admin, self::Vip], true);
    }

    public function canAccessAllContests(): bool
    {
        return in_array($this, [self::Admin, self::Vip], true);
    }
}
