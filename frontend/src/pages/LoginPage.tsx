import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import Alert from '../components/ui/Alert';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('user@contest.test');
  const [password, setPassword] = useState('password');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await login(email, password);
      const isAdminUser =
        session.user.role === 'admin' && session.permissions.includes('view_admin');
      navigate(isAdminUser ? '/admin' : '/');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout">
      <div className="auth-hero">
        <h1>Compete. Score. Win.</h1>
        <p>
          Join live contests, answer questions across multiple formats, and climb the
          leaderboard to claim prizes.
        </p>
        <div className="auth-hero__stats">
          <div className="auth-hero__stat">
            <strong>3</strong>
            <span>Question types</span>
          </div>
          <div className="auth-hero__stat">
            <strong>VIP</strong>
            <span>Exclusive access</span>
          </div>
          <div className="auth-hero__stat">
            <strong>Live</strong>
            <span>Leaderboards</span>
          </div>
        </div>
      </div>

      <div className="auth-form-wrap">
        <div className="auth-form-card">
          <h2 className="auth-form-card__title">Welcome back</h2>
          <p className="auth-form-card__desc">Sign in to join contests and track your progress.</p>

          {error && <Alert variant="error">{error}</Alert>}

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>
            <button type="submit" className="btn btn--primary btn--block" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="form-footer">
            No account? <Link to="/register">Create one</Link>
          </p>

          <div className="demo-panel">
            <p className="demo-panel__title">Demo accounts</p>
            <code>vip@contest.test / password</code>
            <code>user@contest.test / password</code>
          </div>
          <p className="form-footer" style={{ marginTop: '1rem' }}>
            Administrators: <Link to="/admin/login">Sign in here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
