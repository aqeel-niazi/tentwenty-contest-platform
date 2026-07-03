<?php

namespace Database\Seeders;

use App\Enums\PermissionSlug;
use App\Enums\UserRole;
use App\Models\Permission;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PermissionSeeder extends Seeder
{
    public function run(): void
    {
        foreach (PermissionSlug::all() as $permission) {
            Permission::query()->updateOrCreate(
                ['slug' => $permission->value],
                [
                    'name' => $permission->label(),
                    'group' => $permission->group(),
                    'description' => $permission->description(),
                ],
            );
        }

        $allPermissionIds = Permission::query()->pluck('id');

        DB::table('role_permissions')->where('role', UserRole::Admin->value)->delete();
        foreach ($allPermissionIds as $permissionId) {
            DB::table('role_permissions')->insert([
                'role' => UserRole::Admin->value,
                'permission_id' => $permissionId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }
}
