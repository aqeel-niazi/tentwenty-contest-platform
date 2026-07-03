<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Services\PermissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RolePermissionController extends Controller
{
    public function __construct(private readonly PermissionService $permissionService) {}

    public function index(): JsonResponse
    {
        $permissions = Permission::query()->orderBy('group')->orderBy('name')->get();

        $rolePermissions = collect(UserRole::cases())->mapWithKeys(function (UserRole $role) {
            return [$role->value => $this->permissionService->resolveForRole($role)];
        });

        return response()->json([
            'data' => [
                'permissions' => $permissions->groupBy('group')->map(fn ($group) => $group->map(fn ($p) => [
                    'id' => $p->id,
                    'slug' => $p->slug,
                    'name' => $p->name,
                    'description' => $p->description,
                    'group' => $p->group,
                ])),
                'roles' => collect(UserRole::cases())->map(fn (UserRole $role) => [
                    'value' => $role->value,
                    'label' => ucfirst($role->value),
                    'permissions' => $rolePermissions[$role->value] ?? [],
                    'description' => match ($role) {
                        UserRole::Admin => 'Full platform access. Can use admin panel when granted permissions.',
                        UserRole::Vip => 'Can participate in VIP and normal contests.',
                        UserRole::Normal => 'Can participate in normal contests only.',
                    },
                ]),
            ],
        ]);
    }

    public function updateAdminPermissions(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'permissions' => ['required', 'array'],
            'permissions.*' => ['string', Rule::exists('permissions', 'slug')],
        ]);

        $this->permissionService->syncRolePermissions(UserRole::Admin, $validated['permissions']);

        return response()->json([
            'message' => 'Admin role permissions updated successfully.',
            'data' => [
                'role' => UserRole::Admin->value,
                'permissions' => $this->permissionService->resolveForRole(UserRole::Admin),
            ],
        ]);
    }

    public function mePermissions(Request $request): JsonResponse
    {
        return response()->json([
            'data' => [
                'permissions' => $this->permissionService->resolveForUser($request->user()),
            ],
        ]);
    }
}
