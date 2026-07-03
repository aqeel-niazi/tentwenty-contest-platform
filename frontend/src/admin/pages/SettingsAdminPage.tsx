import { useEffect, useState } from 'react';
import { fetchPlatformSettings, updatePlatformSettings } from '../../api/admin';
import { getErrorMessage } from '../../api/client';
import LoadingState from '../../components/ui/LoadingState';
import type { PlatformSettings } from '../../types/admin';

export default function SettingsAdminPage() {
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [form, setForm] = useState({
    system_notifications_enabled: true,
    email_notifications_enabled: false,
    mail_mailer: 'smtp',
    mail_host: '',
    mail_port: '2525',
    mail_username: '',
    mail_password: '',
    mail_encryption: 'tls',
    mail_from_address: '',
    mail_from_name: 'TenTwenty Contest Platform',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPlatformSettings()
      .then((data) => {
        setSettings(data);
        setForm({
          system_notifications_enabled: data.system_notifications_enabled,
          email_notifications_enabled: data.email_notifications_enabled,
          mail_mailer: data.mail_mailer || 'smtp',
          mail_host: data.mail_host || '',
          mail_port: data.mail_port ? String(data.mail_port) : '2525',
          mail_username: data.mail_username || '',
          mail_password: '',
          mail_encryption: data.mail_encryption || 'tls',
          mail_from_address: data.mail_from_address || '',
          mail_from_name: data.mail_from_name || 'TenTwenty Contest Platform',
        });
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const response = await updatePlatformSettings({
        system_notifications_enabled: form.system_notifications_enabled,
        email_notifications_enabled: form.email_notifications_enabled,
        mail_mailer: form.mail_mailer || null,
        mail_host: form.mail_host || null,
        mail_port: form.mail_port ? Number(form.mail_port) : null,
        mail_username: form.mail_username || null,
        mail_password: form.mail_password || undefined,
        mail_encryption: form.mail_encryption || null,
        mail_from_address: form.mail_from_address || null,
        mail_from_name: form.mail_from_name || null,
      });
      setSettings(response.data);
      setMessage(response.message);
      setForm((current) => ({ ...current, mail_password: '' }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!settings && !error) return <LoadingState label="Loading notification settings" />;
  if (error && !settings) return <p style={{ color: '#f87171' }}>{error}</p>;

  return (
    <div>
      <header className="admin-page-header">
        <div>
          <h1>Notification settings</h1>
          <p>
            Choose how users and admins are notified about contests — in-app alerts, email, or
            both.
          </p>
        </div>
      </header>

      {settings && !settings.mail_ready && settings.email_notifications_enabled && (
        <div className="admin-alert admin-alert--warning">
          <strong>Email delivery is not fully configured.</strong>
          <ul>
            {settings.mail_issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
          <p>
            In-app notifications still work. Email is skipped until SMTP or Mailtrap credentials are
            complete.
          </p>
        </div>
      )}

      {settings && (
        <div className="admin-panel" style={{ marginBottom: '1.25rem' }}>
          <div className="admin-panel__head">
            <h2>Current status</h2>
          </div>
          <div className="admin-settings-status">
            <div className="admin-settings-status__item">
              <span>System notifications</span>
              <strong>{settings.system_notifications_enabled ? 'Enabled' : 'Disabled'}</strong>
            </div>
            <div className="admin-settings-status__item">
              <span>Email notifications</span>
              <strong>{settings.email_notifications_enabled ? 'Enabled' : 'Disabled'}</strong>
            </div>
            <div className="admin-settings-status__item">
              <span>Email delivery</span>
              <strong>
                {!settings.email_notifications_enabled
                  ? 'Off'
                  : settings.mail_ready
                    ? 'Ready'
                    : 'Needs configuration'}
              </strong>
            </div>
          </div>
        </div>
      )}

      {error && <p style={{ color: '#f87171', marginBottom: '1rem' }}>{error}</p>}
      {message && <p style={{ color: '#86efac', marginBottom: '1rem' }}>{message}</p>}

      <form onSubmit={handleSubmit} className="admin-form">
        <div className="admin-panel__head" style={{ padding: '0 0 1rem', border: 0 }}>
          <h2>Delivery channels</h2>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.85rem' }}>
            Disable email to send system notifications only. Contest flows are never blocked when
            mail is missing.
          </p>
        </div>

        <div className="admin-form__checks">
          <label>
            <input
              type="checkbox"
              checked={form.system_notifications_enabled}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  system_notifications_enabled: event.target.checked,
                }))
              }
            />
            Enable in-app system notifications
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.email_notifications_enabled}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  email_notifications_enabled: event.target.checked,
                }))
              }
            />
            Enable email notifications
          </label>
        </div>

        {form.email_notifications_enabled && (
          <>
            <div className="admin-panel__head" style={{ padding: '1.5rem 0 1rem', border: 0 }}>
              <h2>SMTP / Mailtrap</h2>
              <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.85rem' }}>
                Leave fields blank to use values from the server <code>.env</code> file.
              </p>
            </div>

            <div className="admin-form__row">
              <div className="field">
                <label>Mailer</label>
                <select
                  value={form.mail_mailer}
                  onChange={(event) => setForm((c) => ({ ...c, mail_mailer: event.target.value }))}
                >
                  <option value="smtp">SMTP</option>
                  <option value="log">Log (development)</option>
                </select>
              </div>
              <div className="field">
                <label>Encryption</label>
                <select
                  value={form.mail_encryption}
                  onChange={(event) =>
                    setForm((c) => ({ ...c, mail_encryption: event.target.value }))
                  }
                >
                  <option value="tls">TLS</option>
                  <option value="ssl">SSL</option>
                  <option value="">None</option>
                </select>
              </div>
            </div>

            <div className="admin-form__row">
              <div className="field">
                <label>Host</label>
                <input
                  value={form.mail_host}
                  onChange={(event) => setForm((c) => ({ ...c, mail_host: event.target.value }))}
                  placeholder="sandbox.smtp.mailtrap.io"
                />
              </div>
              <div className="field">
                <label>Port</label>
                <input
                  value={form.mail_port}
                  onChange={(event) => setForm((c) => ({ ...c, mail_port: event.target.value }))}
                  placeholder="2525"
                />
              </div>
            </div>

            <div className="admin-form__row">
              <div className="field">
                <label>Username</label>
                <input
                  value={form.mail_username}
                  onChange={(event) =>
                    setForm((c) => ({ ...c, mail_username: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label>
                  Password
                  {settings?.mail_password_set ? ' (saved — leave blank to keep)' : ''}
                </label>
                <input
                  type="password"
                  value={form.mail_password}
                  onChange={(event) =>
                    setForm((c) => ({ ...c, mail_password: event.target.value }))
                  }
                  autoComplete="new-password"
                />
              </div>
            </div>

            <div className="admin-form__row">
              <div className="field">
                <label>From address</label>
                <input
                  type="email"
                  value={form.mail_from_address}
                  onChange={(event) =>
                    setForm((c) => ({ ...c, mail_from_address: event.target.value }))
                  }
                  placeholder="hello@contest.test"
                />
              </div>
              <div className="field">
                <label>From name</label>
                <input
                  value={form.mail_from_name}
                  onChange={(event) =>
                    setForm((c) => ({ ...c, mail_from_name: event.target.value }))
                  }
                />
              </div>
            </div>
          </>
        )}

        <div className="admin-actions">
          <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save notification settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
