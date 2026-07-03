import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchDashboard } from '../../api/admin';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import LoadingState from '../../components/ui/LoadingState';
import type { DashboardStats, PermissionSlug } from '../../types/admin';

type QuickAction = {
  to: string;
  label: string;
  permission: PermissionSlug;
  superAdminOnly?: boolean;
};

const quickActions: QuickAction[] = [
  { to: '/admin/contests', label: 'Manage contests', permission: 'manage_contests' },
  { to: '/admin/prizes', label: 'Manage prizes', permission: 'manage_prizes' },
  { to: '/admin/users', label: 'Manage users', permission: 'manage_users' },
  { to: '/admin/settings', label: 'Notification settings', permission: 'manage_settings' },
  { to: '/admin/roles', label: 'Roles', permission: 'view_admin', superAdminOnly: true },
];

export default function DashboardPage() {
  const { hasPermission, isSuperAdmin, permissions } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState('');

  const canManageContests = hasPermission('manage_contests');
  const canManageSettings = hasPermission('manage_settings');

  const visibleQuickActions = quickActions.filter(
    (action) => hasPermission(action.permission) && (!action.superAdminOnly || isSuperAdmin),
  );

  const hasOnlyDashboardAccess =
    permissions.length === 1 && permissions.includes('view_admin') && !isSuperAdmin;

  useEffect(() => {
    fetchDashboard()
      .then(setStats)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <p style={{ color: '#f87171' }}>{error}</p>;
  if (!stats) return <LoadingState label="Loading dashboard" />;

  const cards = [
    { label: 'Total users', value: stats.users_total },
    { label: 'Contests', value: stats.contests_total },
    { label: 'Active contests', value: stats.contests_active },
    { label: 'Featured', value: stats.contests_featured },
    { label: 'Participations', value: stats.participations_total },
    { label: 'Prizes awarded', value: stats.prizes_awarded },
  ];

  return (
    <div>
      <header className="admin-page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Overview of platform activity and contest health.</p>
        </div>
        {canManageContests && (
          <Link to="/admin/contests/new" className="admin-btn admin-btn--primary">
            + New contest
          </Link>
        )}
      </header>

      {hasOnlyDashboardAccess && (
        <div className="admin-alert" style={{ borderColor: 'rgba(99, 102, 241, 0.35)', background: 'rgba(49, 46, 129, 0.25)', color: '#c7d2fe' }}>
          <strong>Dashboard-only access</strong>
          <p style={{ color: '#a5b4fc' }}>
            Your account can view this dashboard only. Ask a super admin to grant permissions such
            as Manage Contests, Manage Prizes, or Manage Users to access other admin sections.
          </p>
        </div>
      )}

      {stats.mail_alarm && canManageSettings && (
        <div className="admin-alert admin-alert--warning">
          <strong>Email delivery is not configured.</strong>
          <p>
            Email notifications are enabled but SMTP/Mailtrap credentials are incomplete. In-app
            notifications still work.
          </p>
          {stats.mail_issues && stats.mail_issues.length > 0 && (
            <ul>
              {stats.mail_issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          )}
          <Link to="/admin/settings" className="admin-btn admin-btn--ghost" style={{ marginTop: '0.75rem' }}>
            Open notification settings
          </Link>
        </div>
      )}

      <div className="admin-stats">
        {cards.map((card) => (
          <div key={card.label} className="admin-stat">
            <div className="admin-stat__value">{card.value}</div>
            <div className="admin-stat__label">{card.label}</div>
          </div>
        ))}
      </div>

      {visibleQuickActions.length > 0 && (
        <div className="admin-panel">
          <div className="admin-panel__head">
            <h2>Quick actions</h2>
          </div>
          <div style={{ padding: '1.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {visibleQuickActions.map((action) => (
              <Link key={action.to} to={action.to} className="admin-btn admin-btn--ghost">
                {action.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
