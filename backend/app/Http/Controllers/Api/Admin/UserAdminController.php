<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminUserResource;
use App\Models\User;
use App\Services\PermissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class UserAdminController extends Controller
{
    public function __construct(private readonly PermissionService $permissionService) {}

    public function index(Request $request): JsonResponse
    {
        $users = User::query()
            ->with('permissions')
            ->withCount(['participations', 'prizes'])
            ->when($request->filled('role'), fn ($q) => $q->where('role', $request->string('role')))
            ->when($request->filled('search'), function ($q) use ($request) {
                $search = '%'.$request->string('search').'%';
                $q->where(fn ($inner) => $inner
                    ->where('name', 'like', $search)
                    ->orWhere('email', 'like', $search));
            })
            ->orderByDesc('created_at')
            ->paginate($request->integer('per_page', 20));

        return response()->json([
            'data' => AdminUserResource::collection($users->items()),
            'meta' => [
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
                'total' => $users->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'role' => ['sometimes', Rule::in([
                UserRole::Admin->value,
                UserRole::Normal->value,
                UserRole::Vip->value,
            ])],
            'permissions' => [
                Rule::requiredIf(fn () => $request->input('role', UserRole::Admin->value) === UserRole::Admin->value),
                'array',
                'min:1',
            ],
            'permissions.*' => ['string', 'exists:permissions,slug'],
        ]);

        $role = isset($validated['role'])
            ? UserRole::from($validated['role'])
            : UserRole::Admin;

        $user = User::query()->create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => $role,
            'is_super_admin' => false,
        ]);

        if ($role === UserRole::Admin) {
            $this->permissionService->syncUserPermissions($user, $validated['permissions']);
        }

        $user->load('permissions')->loadCount(['participations', 'prizes']);

        return response()->json([
            'message' => 'User account created successfully.',
            'data' => new AdminUserResource($user),
        ], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $actor = $request->user();

        if ($user->isSuperAdmin()) {
            $validated = $request->validate([
                'name' => ['sometimes', 'string', 'max:255'],
                'email' => ['sometimes', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            ]);

            $user->update($validated);

            $user->load('permissions')->loadCount(['participations', 'prizes']);

            return response()->json([
                'message' => 'Super admin updated successfully.',
                'data' => new AdminUserResource($user),
            ]);
        }

        if (! $actor->isSuperAdmin()) {
            if ($user->role === UserRole::Admin) {
                throw ValidationException::withMessages([
                    'user' => ['Only the super admin can manage other admin accounts.'],
                ]);
            }

            $validated = $request->validate([
                'name' => ['sometimes', 'string', 'max:255'],
                'email' => ['sometimes', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
                'role' => ['sometimes', Rule::in([UserRole::Normal->value, UserRole::Vip->value])],
            ]);

            $user->update(collect($validated)->only(['name', 'email', 'role'])->all());
            $user->load('permissions')->loadCount(['participations', 'prizes']);

            return response()->json([
                'message' => 'User updated successfully.',
                'data' => new AdminUserResource($user),
            ]);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'role' => ['sometimes', Rule::enum(UserRole::class)],
            'permissions' => ['sometimes', 'array', 'min:1'],
            'permissions.*' => ['string', 'exists:permissions,slug'],
        ]);

        if ($user->id === $actor->id && isset($validated['role']) && $validated['role'] !== UserRole::Admin->value) {
            throw ValidationException::withMessages([
                'role' => ['You cannot remove your own admin role.'],
            ]);
        }

        $user->update(collect($validated)->only(['name', 'email', 'role'])->all());

        if ($user->role === UserRole::Admin && isset($validated['permissions'])) {
            $this->permissionService->syncUserPermissions($user, $validated['permissions']);
        }

        if ($user->role !== UserRole::Admin) {
            $user->permissions()->detach();
        }

        $user->load('permissions')->loadCount(['participations', 'prizes']);

        return response()->json([
            'message' => 'User updated successfully.',
            'data' => new AdminUserResource($user),
        ]);
    }
}
