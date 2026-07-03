<?php

namespace App\Enums;

enum PermissionSlug: string
{
    case ViewAdmin = 'view_admin';
    case ManageContests = 'manage_contests';
    case ManageQuestions = 'manage_questions';
    case ManagePrizes = 'manage_prizes';
    case ManageUsers = 'manage_users';
    case ManageRoles = 'manage_roles';
    case ManageSettings = 'manage_settings';

    public function label(): string
    {
        return match ($this) {
            self::ViewAdmin => 'View Admin Panel',
            self::ManageContests => 'Manage Contests',
            self::ManageQuestions => 'Manage Questions',
            self::ManagePrizes => 'Manage Prizes',
            self::ManageUsers => 'Manage Users',
            self::ManageRoles => 'Manage Roles & Permissions',
            self::ManageSettings => 'Manage Notification Settings',
        };
    }

    public function group(): string
    {
        return match ($this) {
            self::ViewAdmin, self::ManageSettings => 'access',
            self::ManageContests, self::ManageQuestions => 'contests',
            self::ManagePrizes => 'prizes',
            self::ManageUsers, self::ManageRoles => 'users',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::ViewAdmin => 'Access the admin dashboard and navigation.',
            self::ManageContests => 'Create, edit, delete, and publish contests.',
            self::ManageQuestions => 'Add, edit, and remove contest questions.',
            self::ManagePrizes => 'Configure prizes and manually award winners.',
            self::ManageUsers => 'View users and change their roles.',
            self::ManageRoles => 'Configure role-based permissions for admin staff.',
            self::ManageSettings => 'Configure in-app and email notification delivery.',
        };
    }

    /** @return list<self> */
    public static function all(): array
    {
        return self::cases();
    }
}
