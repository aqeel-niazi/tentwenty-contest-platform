<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class ApiDocumentationController extends Controller
{
    public function index(Request $request): JsonResponse|Response
    {
        $baseUrl = rtrim(config('app.url'), '/').'/api';
        $docs = $this->documentation($baseUrl);

        if ($request->query('format') === 'html' || $request->accepts('text/html')) {
            return response($this->toHtml($docs), 200, ['Content-Type' => 'text/html; charset=UTF-8']);
        }

        return response()->json($docs);
    }

    /** @return array<string, mixed> */
    private function documentation(string $baseUrl): array
    {
        return [
            'name' => 'TenTwenty Contest Platform API',
            'version' => '1.0',
            'base_url' => $baseUrl,
            'authentication' => [
                'type' => 'Bearer token (Laravel Sanctum)',
                'header' => 'Authorization: Bearer {token}',
                'obtain_via' => ['POST /api/auth/login', 'POST /api/auth/register'],
            ],
            'rate_limits' => [
                'auth' => '10 requests/minute per IP',
                'api' => '60 requests/minute per user or IP',
            ],
            'resources' => [
                'json_docs' => $baseUrl.'/docs',
                'html_docs' => $baseUrl.'/docs?format=html',
                'markdown' => 'backend/README.md (in repository)',
                'postman' => 'postman/Contest-System-API.postman_collection.json (in repository)',
                'health' => str_replace('/api', '/up', $baseUrl),
            ],
            'groups' => [
                [
                    'name' => 'Auth',
                    'endpoints' => [
                        ['method' => 'POST', 'path' => '/auth/register', 'auth' => false, 'description' => 'Register user'],
                        ['method' => 'POST', 'path' => '/auth/login', 'auth' => false, 'description' => 'Login, receive token'],
                        ['method' => 'POST', 'path' => '/auth/logout', 'auth' => true, 'description' => 'Revoke token'],
                        ['method' => 'GET', 'path' => '/auth/me', 'auth' => true, 'description' => 'Profile + permissions'],
                    ],
                ],
                [
                    'name' => 'Contests',
                    'endpoints' => [
                        ['method' => 'GET', 'path' => '/contests', 'auth' => 'optional', 'description' => 'List contests (?shuffle=1)'],
                        ['method' => 'GET', 'path' => '/contests/{id}', 'auth' => 'optional', 'description' => 'Contest details'],
                        ['method' => 'GET', 'path' => '/contests/{id}/leaderboard', 'auth' => 'optional', 'description' => 'Leaderboard'],
                    ],
                ],
                [
                    'name' => 'Participation',
                    'endpoints' => [
                        ['method' => 'POST', 'path' => '/contests/{id}/join', 'auth' => true, 'description' => 'Join contest'],
                        ['method' => 'GET', 'path' => '/contests/{id}/questions', 'auth' => true, 'description' => 'Questions (in progress)'],
                        ['method' => 'POST', 'path' => '/contests/{id}/submit', 'auth' => true, 'description' => 'Submit answers'],
                    ],
                ],
                [
                    'name' => 'User History',
                    'endpoints' => [
                        ['method' => 'GET', 'path' => '/user/stats', 'auth' => true, 'description' => 'Joined/won/lost/pending counts'],
                        ['method' => 'GET', 'path' => '/user/history', 'auth' => true, 'description' => 'Completed participations'],
                        ['method' => 'GET', 'path' => '/user/in-progress', 'auth' => true, 'description' => 'Active participations'],
                        ['method' => 'GET', 'path' => '/user/prizes', 'auth' => true, 'description' => 'Prizes won'],
                    ],
                ],
                [
                    'name' => 'Notifications',
                    'endpoints' => [
                        ['method' => 'GET', 'path' => '/notifications', 'auth' => true, 'description' => 'List notifications'],
                        ['method' => 'POST', 'path' => '/notifications/{id}/read', 'auth' => true, 'description' => 'Mark read'],
                        ['method' => 'POST', 'path' => '/notifications/read-all', 'auth' => true, 'description' => 'Mark all read'],
                    ],
                ],
                [
                    'name' => 'Admin',
                    'endpoints' => [
                        ['method' => 'GET', 'path' => '/admin/dashboard', 'auth' => true, 'permission' => 'view_admin', 'description' => 'Dashboard stats'],
                        ['method' => 'GET', 'path' => '/admin/permissions/me', 'auth' => true, 'permission' => 'view_admin', 'description' => 'My permissions'],
                        ['method' => 'GET', 'path' => '/admin/settings', 'auth' => true, 'permission' => 'manage_settings', 'description' => 'Notification settings'],
                        ['method' => 'PUT', 'path' => '/admin/settings', 'auth' => true, 'permission' => 'manage_settings', 'description' => 'Update settings'],
                        ['method' => 'GET', 'path' => '/admin/contests', 'auth' => true, 'permission' => 'manage_contests', 'description' => 'List contests'],
                        ['method' => 'POST', 'path' => '/admin/contests', 'auth' => true, 'permission' => 'manage_contests', 'description' => 'Create contest'],
                        ['method' => 'GET', 'path' => '/admin/contests/{id}', 'auth' => true, 'permission' => 'manage_contests', 'description' => 'Show contest'],
                        ['method' => 'PUT', 'path' => '/admin/contests/{id}', 'auth' => true, 'permission' => 'manage_contests', 'description' => 'Update contest'],
                        ['method' => 'POST', 'path' => '/admin/contests/{id}/close', 'auth' => true, 'permission' => 'manage_contests', 'description' => 'Close contest now'],
                        ['method' => 'DELETE', 'path' => '/admin/contests/{id}', 'auth' => true, 'permission' => 'manage_contests', 'description' => 'Delete contest'],
                        ['method' => 'GET', 'path' => '/admin/contests/{id}/questions', 'auth' => true, 'permission' => 'manage_questions', 'description' => 'List questions'],
                        ['method' => 'POST', 'path' => '/admin/contests/{id}/questions', 'auth' => true, 'permission' => 'manage_questions', 'description' => 'Add question'],
                        ['method' => 'PUT', 'path' => '/admin/contests/{id}/questions/{q}', 'auth' => true, 'permission' => 'manage_questions', 'description' => 'Update question'],
                        ['method' => 'DELETE', 'path' => '/admin/contests/{id}/questions/{q}', 'auth' => true, 'permission' => 'manage_questions', 'description' => 'Delete question'],
                        ['method' => 'POST', 'path' => '/admin/contests/{id}/questions/reorder', 'auth' => true, 'permission' => 'manage_questions', 'description' => 'Reorder questions'],
                        ['method' => 'GET', 'path' => '/admin/prizes', 'auth' => true, 'permission' => 'manage_prizes', 'description' => 'List prizes'],
                        ['method' => 'POST', 'path' => '/admin/prizes', 'auth' => true, 'permission' => 'manage_prizes', 'description' => 'Award prize'],
                        ['method' => 'PUT', 'path' => '/admin/prizes/{id}', 'auth' => true, 'permission' => 'manage_prizes', 'description' => 'Update prize'],
                        ['method' => 'DELETE', 'path' => '/admin/prizes/{id}', 'auth' => true, 'permission' => 'manage_prizes', 'description' => 'Revoke prize'],
                        ['method' => 'POST', 'path' => '/admin/contests/{id}/prizes/recalculate', 'auth' => true, 'permission' => 'manage_prizes', 'description' => 'Recalculate winner'],
                        ['method' => 'GET', 'path' => '/admin/users', 'auth' => true, 'permission' => 'manage_users', 'description' => 'List users'],
                        ['method' => 'POST', 'path' => '/admin/users', 'auth' => true, 'permission' => 'super_admin', 'description' => 'Create user'],
                        ['method' => 'PUT', 'path' => '/admin/users/{id}', 'auth' => true, 'permission' => 'manage_users', 'description' => 'Update user'],
                        ['method' => 'GET', 'path' => '/admin/roles', 'auth' => true, 'permission' => 'super_admin', 'description' => 'Role descriptions'],
                    ],
                ],
            ],
        ];
    }

    /** @param array<string, mixed> $docs */
    private function toHtml(array $docs): string
    {
        $groups = '';
        foreach ($docs['groups'] as $group) {
            $rows = '';
            foreach ($group['endpoints'] as $endpoint) {
                $auth = is_bool($endpoint['auth'])
                    ? ($endpoint['auth'] ? 'Yes' : 'No')
                    : ucfirst((string) $endpoint['auth']);
                $permission = $endpoint['permission'] ?? '—';
                $rows .= sprintf(
                    '<tr><td><code>%s</code></td><td><code>%s</code></td><td>%s</td><td>%s</td><td>%s</td></tr>',
                    htmlspecialchars($endpoint['method']),
                    htmlspecialchars($endpoint['path']),
                    htmlspecialchars($auth),
                    htmlspecialchars($permission),
                    htmlspecialchars($endpoint['description']),
                );
            }
            $groups .= sprintf(
                '<section><h2>%s</h2><table><thead><tr><th>Method</th><th>Path</th><th>Auth</th><th>Permission</th><th>Description</th></tr></thead><tbody>%s</tbody></table></section>',
                htmlspecialchars($group['name']),
                $rows,
            );
        }

        return <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{$docs['name']} — Documentation</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 0; background: #0f172a; color: #e2e8f0; line-height: 1.5; }
    .wrap { max-width: 1100px; margin: 0 auto; padding: 2rem 1.5rem 3rem; }
    h1 { margin: 0 0 0.25rem; font-size: 1.6rem; }
    .meta { color: #94a3b8; margin-bottom: 1.5rem; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 0.75rem; padding: 1rem 1.25rem; margin-bottom: 1.5rem; }
    .card a { color: #93c5fd; }
    section { margin-bottom: 2rem; }
    h2 { font-size: 1.1rem; margin-bottom: 0.75rem; color: #f8fafc; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
    th, td { text-align: left; padding: 0.55rem 0.65rem; border-bottom: 1px solid #334155; vertical-align: top; }
    th { color: #94a3b8; font-weight: 600; }
    code { background: #0f172a; padding: 0.1rem 0.35rem; border-radius: 0.25rem; font-size: 0.85em; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>{$docs['name']}</h1>
    <p class="meta">Version {$docs['version']} · Base URL <code>{$docs['base_url']}</code></p>
    <div class="card">
      <p><strong>Authentication:</strong> {$docs['authentication']['type']}</p>
      <p><strong>Header:</strong> <code>{$docs['authentication']['header']}</code></p>
      <p><strong>Rate limits:</strong> Auth — {$docs['rate_limits']['auth']}; API — {$docs['rate_limits']['api']}</p>
      <p>
        <a href="{$docs['resources']['json_docs']}">JSON docs</a> ·
        <a href="{$docs['resources']['health']}">Health check</a> ·
        Postman: <code>postman/Contest-System-API.postman_collection.json</code>
      </p>
    </div>
    {$groups}
  </div>
</body>
</html>
HTML;
    }
}
