import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/NotificationBell';
import type { PermissionSlug } from '../types/admin';
import '../admin/admin.css';

const navItems: { to: string; label: string; permission: PermissionSlug; superAdminOnly?: boolean; end?: boolean }[] = [
  { to: '/admin', label: 'Dashboard', permission: 'view_admin', end: true },
  { to: '/admin/contests', label: 'Contests', permission: 'manage_contests' },
  { to: '/admin/prizes', label: 'Prizes', permission: 'manage_prizes' },
  { to: '/admin/users', label: 'Users', permission: 'manage_users' },
  { to: '/admin/settings', label: 'Notification settings', permission: 'manage_settings' },
  { to: '/admin/roles', label: 'Roles', permission: 'view_admin', superAdminOnly: true },
];

export default function AdminLayout() {
  const { user, hasPermission, isSuperAdmin, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/admin/login');
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand">
          <span className="admin-sidebar__logo">TT</span>
          <div>
            <strong>TenTwenty</strong>
            <small>CONTEST PLATFORM · Admin</small>
          </div>
        </div>

        <nav className="admin-sidebar__nav">
          {navItems
            .filter((item) => hasPermission(item.permission))
            .filter((item) => !item.superAdminOnly || isSuperAdmin)
            .map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className="admin-sidebar__link">
                {item.label}
              </NavLink>
            ))}
        </nav>

        <div className="admin-sidebar__footer">
          <div className="admin-sidebar__user">
            <span>
              {user?.name}
              {isSuperAdmin && (
                <small style={{ display: 'block', color: '#a5b4fc', fontSize: '0.68rem' }}>
                  Super admin
                </small>
              )}
            </span>
            <button type="button" className="admin-sidebar__logout" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar__actions">
            <NotificationBell variant="admin" />
            <div className="admin-topbar__user">
              <span className="admin-topbar__avatar" aria-hidden="true">
                {user?.name.charAt(0).toUpperCase()}
              </span>
              <div className="admin-topbar__meta">
                <span className="admin-topbar__name">{user?.name}</span>
                {isSuperAdmin && <span className="admin-topbar__role">Super admin</span>}
              </div>
            </div>
          </div>
        </header>

        <div className="admin-main__content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
