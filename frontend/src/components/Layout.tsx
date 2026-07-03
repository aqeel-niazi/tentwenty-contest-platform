import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Badge from './ui/Badge';
import NotificationBell from './NotificationBell';

export default function Layout() {
  const { user, logout, isGuest } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="app">
      <div className="app__glow" aria-hidden="true" />
      <header className="header">
        <div className="header__inner">
          <Link to="/" className="logo">
            <span className="logo__mark">TT</span>
            <span className="logo__text">
              TenTwenty
              <small>CONTEST PLATFORM</small>
            </span>
          </Link>

          <nav className="header__nav">
            <NavLink to="/" end>
              Contests
            </NavLink>
            {!isGuest && (
              <>
                <NavLink to="/in-progress">In Progress</NavLink>
                <NavLink to="/history">History</NavLink>
                <NavLink to="/prizes">Prizes</NavLink>
              </>
            )}
          </nav>

          <div className="header__actions">
            {isGuest ? (
              <>
                <Link to="/login" className="link-quiet">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn--primary btn--sm">
                  Get started
                </Link>
              </>
            ) : (
              <>
                <NotificationBell />
                <div className="user-chip">
                  <span className="user-chip__avatar" aria-hidden="true">
                    {user?.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="user-chip__meta">
                    <span className="user-chip__name">{user?.name}</span>
                    <Badge variant="role">{user?.role}</Badge>
                  </div>
                </div>
                <button type="button" onClick={handleLogout} className="btn btn--ghost btn--sm">
                  Sign out
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
