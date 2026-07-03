import { useEffect, useState } from 'react';
import { fetchRolesAndPermissions } from '../../api/admin';
import { getErrorMessage } from '../../api/client';
import LoadingState from '../../components/ui/LoadingState';
import type { RoleInfo } from '../../types/admin';

export default function RolesAdminPage() {
  const [roles, setRoles] = useState<RoleInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchRolesAndPermissions()
      .then((data) => setRoles(data.roles))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading roles" />;
  if (error) return <p style={{ color: '#f87171' }}>{error}</p>;

  return (
    <div>
      <header className="admin-page-header">
        <div>
          <h1>Roles</h1>
          <p>
            Platform roles control contest access. Admin permissions are assigned per user when
            creating or editing accounts in Users.
          </p>
        </div>
      </header>

      <div className="admin-panel">
        <div className="admin-panel__head">
          <h2>User roles</h2>
        </div>
        <div style={{ padding: '1.25rem' }}>
          {roles.map((role) => (
            <div
              key={role.value}
              style={{
                padding: '0.85rem 0',
                borderBottom: '1px solid rgba(255,255,255,0.04)',
              }}
            >
              <strong style={{ color: '#e2e8f0' }}>{role.label}</strong>
              <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.88rem' }}>
                {role.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
