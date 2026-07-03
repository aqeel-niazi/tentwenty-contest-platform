import { type FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import '../admin.css';

export default function AdminLoginPage() {
  const { login, isAdmin, hasPermission, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@contest.test');
  const [password, setPassword] = useState('password');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!authLoading && isAdmin && hasPermission('view_admin')) {
    return <Navigate to="/admin" replace />;
  }

  if (authLoading) {
    return (
      <div className="admin-login">
        <div className="admin-login__loader">
          <div className="admin-login__spinner" />
          <p>Loading…</p>
        </div>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await login(email, password);
      if (session.user.role !== 'admin' || !session.permissions.includes('view_admin')) {
        setError('This account does not have administrator access.');
        await logout();
        return;
      }
      navigate('/admin');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-login">
      <div className="admin-login__bg" aria-hidden="true">
        <div className="admin-login__orb admin-login__orb--1" />
        <div className="admin-login__orb admin-login__orb--2" />
        <div className="admin-login__grid" />
      </div>

      <div className="admin-login__layout">
        <aside className="admin-login__brand">
          <div className="admin-login__brand-inner">
            <div className="admin-login__logo-wrap">
              <span className="admin-login__logo">TT</span>
            </div>
            <h1 className="admin-login__brand-title">TenTwenty</h1>
            <p className="admin-login__brand-tagline">CONTEST PLATFORM</p>
            <p className="admin-login__brand-desc">
              Manage contests, questions, prizes, users, and permissions from one
              control center.
            </p>
            <ul className="admin-login__features">
              <li>Contest & question management</li>
              <li>Prize awards & leaderboards</li>
              <li>Role-based access control</li>
            </ul>
          </div>
        </aside>

        <main className="admin-login__panel">
          <div className="admin-login__card">
            <div className="admin-login__card-header">
              <span className="admin-login__badge">Admin only</span>
              <h2>Sign in to dashboard</h2>
              <p>Use your administrator credentials to continue.</p>
            </div>

            {error && (
              <div className="admin-login__alert" role="alert">
                <span className="admin-login__alert-icon">!</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="admin-login__form">
              <div className="admin-login__field">
                <label htmlFor="admin-email">Email address</label>
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@contest.test"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="admin-login__field">
                <label htmlFor="admin-password">Password</label>
                <div className="admin-login__password-wrap">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="admin-login__toggle-pw"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="admin-login__submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="admin-login__submit-spinner" />
                    Signing in…
                  </>
                ) : (
                  'Sign in'
                )}
              </button>
            </form>

            <div className="admin-login__hint">
              <span className="admin-login__hint-label">Demo credentials</span>
              <code>admin@contest.test</code>
              <code>password</code>
            </div>
          </div>

          <p className="admin-login__footer">
            TenTwenty CONTEST PLATFORM · Secure admin access
          </p>
        </main>
      </div>
    </div>
  );
}
