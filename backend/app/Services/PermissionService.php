<?php

namespace App\Services;

use App\Enums\PermissionSlug;
use App\Enums\UserRole;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class PermissionService
{
    public function hasPermission(User $user, PermissionSlug|string $permission): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        $slug = $permission instanceof PermissionSlug ? $permission->value : $permission;

        if ($user->role !== UserRole::Admin) {
            return false;
        }

        if ($user->permissions()->exists()) {
            return $user->permissions()->where('slug', $slug)->exists();
        }

        return DB::table('role_permissions')
            ->join('permissions', 'permissions.id', '=', 'role_permissions.permission_id')
            ->where('role_permissions.role', $user->role->value)
            ->where('permissions.slug', $slug)
            ->exists();
    }

    /** @return list<string> */
    public function resolveForUser(User $user): array
    {
        if ($user->isSuperAdmin()) {
            return array_map(fn (PermissionSlug $slug) => $slug->value, PermissionSlug::all());
        }

        if ($user->role !== UserRole::Admin) {
            return [];
        }

        if ($user->permissions()->exists()) {
            return $user->permissions()->pluck('slug')->all();
        }

        return DB::table('role_permissions')
            ->join('permissions', 'permissions.id', '=', 'role_permissions.permission_id')
            ->where('role_permissions.role', $user->role->value)
            ->pluck('permissions.slug')
            ->all();
    }

    /** @return list<string> */
    public function resolveForRole(UserRole $role): array
    {
        return DB::table('role_permissions')
            ->join('permissions', 'permissions.id', '=', 'role_permissions.permission_id')
            ->where('role_permissions.role', $role->value)
            ->pluck('permissions.slug')
            ->all();
    }

    public function syncUserPermissions(User $user, array $permissionSlugs): void
    {
        $ids = Permission::query()->whereIn('slug', $permissionSlugs)->pluck('id');
        $user->permissions()->sync($ids);
    }

    public function syncRolePermissions(UserRole $role, array $permissionSlugs): void
    {
        $permissionIds = Permission::query()->whereIn('slug', $permissionSlugs)->pluck('id');

        DB::table('role_permissions')->where('role', $role->value)->delete();

        foreach ($permissionIds as $permissionId) {
            DB::table('role_permissions')->insert([
                'role' => $role->value,
                'permission_id' => $permissionId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }
}
