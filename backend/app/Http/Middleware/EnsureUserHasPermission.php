<?php

namespace App\Http\Middleware;

use App\Enums\PermissionSlug;
use App\Services\PermissionService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasPermission
{
    public function __construct(private readonly PermissionService $permissions) {}

    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $slug = PermissionSlug::tryFrom($permission)?->value ?? $permission;

        if (! $this->permissions->hasPermission($user, $slug)) {
            return response()->json([
                'message' => 'Forbidden. Missing permission: '.$slug,
            ], 403);
        }

        return $next($request);
    }
}
