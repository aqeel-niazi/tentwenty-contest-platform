<?php

use App\Http\Controllers\Api\Admin\ContestAdminController;
use App\Http\Controllers\Api\ApiDocumentationController;
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\PlatformSettingsController;
use App\Http\Controllers\Api\Admin\PrizeAdminController;
use App\Http\Controllers\Api\Admin\QuestionAdminController;
use App\Http\Controllers\Api\Admin\RolePermissionController;
use App\Http\Controllers\Api\Admin\UserAdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ContestController;
use App\Http\Controllers\Api\LeaderboardController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ParticipationController;
use App\Http\Controllers\Api\UserHistoryController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    $baseUrl = rtrim(config('app.url'), '/').'/api';

    return response()->json([
        'name' => 'TenTwenty Contest Platform API',
        'version' => '1.0',
        'status' => 'ok',
        'documentation' => [
            'html' => $baseUrl.'/docs?format=html',
            'json' => $baseUrl.'/docs',
            'markdown' => 'See backend/README.md in the project repository',
            'postman' => 'Import postman/Contest-System-API.postman_collection.json',
        ],
        'quick_links' => [
            'docs' => $baseUrl.'/docs?format=html',
            'contests' => $baseUrl.'/contests',
            'login' => $baseUrl.'/auth/login',
            'health' => str_replace('/api', '/up', $baseUrl),
        ],
    ]);
});

Route::get('/docs', [ApiDocumentationController::class, 'index']);

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:auth');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:auth');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
    });
});

Route::middleware('throttle:api')->group(function () {
    Route::get('/contests', [ContestController::class, 'index']);
    Route::get('/contests/{contest}', [ContestController::class, 'show']);
    Route::get('/contests/{contest}/leaderboard', [LeaderboardController::class, 'show']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/contests/{contest}/join', [ParticipationController::class, 'join']);
        Route::get('/contests/{contest}/questions', [ParticipationController::class, 'questions']);
        Route::post('/contests/{contest}/submit', [ParticipationController::class, 'submit']);

        Route::get('/user/stats', [UserHistoryController::class, 'stats']);
        Route::get('/user/history', [UserHistoryController::class, 'history']);
        Route::get('/user/in-progress', [UserHistoryController::class, 'inProgress']);
        Route::get('/user/prizes', [UserHistoryController::class, 'prizes']);

        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
        Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead']);

        Route::middleware('admin')->prefix('admin')->group(function () {
            Route::get('/permissions/me', [RolePermissionController::class, 'mePermissions'])
                ->middleware('permission:view_admin');

            Route::get('/dashboard', [DashboardController::class, 'index'])
                ->middleware('permission:view_admin');

            Route::get('/settings', [PlatformSettingsController::class, 'show'])
                ->middleware('permission:manage_settings');
            Route::put('/settings', [PlatformSettingsController::class, 'update'])
                ->middleware('permission:manage_settings');

            Route::get('/contests', [ContestAdminController::class, 'index'])
                ->middleware('permission:manage_contests');
            Route::post('/contests', [ContestAdminController::class, 'store'])
                ->middleware('permission:manage_contests');
            Route::get('/contests/{contest}', [ContestAdminController::class, 'show'])
                ->middleware('permission:manage_contests');
            Route::put('/contests/{contest}', [ContestAdminController::class, 'update'])
                ->middleware('permission:manage_contests');
            Route::post('/contests/{contest}/close', [ContestAdminController::class, 'close'])
                ->middleware('permission:manage_contests');
            Route::delete('/contests/{contest}', [ContestAdminController::class, 'destroy'])
                ->middleware('permission:manage_contests');

            Route::get('/contests/{contest}/questions', [QuestionAdminController::class, 'index'])
                ->middleware('permission:manage_questions');
            Route::post('/contests/{contest}/questions', [QuestionAdminController::class, 'store'])
                ->middleware('permission:manage_questions');
            Route::put('/contests/{contest}/questions/{question}', [QuestionAdminController::class, 'update'])
                ->middleware('permission:manage_questions');
            Route::delete('/contests/{contest}/questions/{question}', [QuestionAdminController::class, 'destroy'])
                ->middleware('permission:manage_questions');
            Route::post('/contests/{contest}/questions/reorder', [QuestionAdminController::class, 'reorder'])
                ->middleware('permission:manage_questions');

            Route::get('/prizes', [PrizeAdminController::class, 'index'])
                ->middleware('permission:manage_prizes');
            Route::post('/prizes', [PrizeAdminController::class, 'store'])
                ->middleware('permission:manage_prizes');
            Route::put('/prizes/{prize}', [PrizeAdminController::class, 'update'])
                ->middleware('permission:manage_prizes');
            Route::delete('/prizes/{prize}', [PrizeAdminController::class, 'destroy'])
                ->middleware('permission:manage_prizes');
            Route::post('/contests/{contest}/prizes/recalculate', [PrizeAdminController::class, 'recalculate'])
                ->middleware('permission:manage_prizes');

            Route::get('/users', [UserAdminController::class, 'index'])
                ->middleware('permission:manage_users');
            Route::post('/users', [UserAdminController::class, 'store'])
                ->middleware('super_admin');
            Route::put('/users/{user}', [UserAdminController::class, 'update'])
                ->middleware('permission:manage_users');

            Route::get('/roles', [RolePermissionController::class, 'index'])
                ->middleware('super_admin');
            Route::put('/roles/admin/permissions', [RolePermissionController::class, 'updateAdminPermissions'])
                ->middleware('super_admin');
        });
    });
});
