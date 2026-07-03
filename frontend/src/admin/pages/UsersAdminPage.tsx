import { type FormEvent, useEffect, useState } from 'react';
import {
  createAdminUser,
  fetchAdminUsers,
  fetchRolesAndPermissions,
  updateAdminUser,
} from '../../api/admin';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import AdminModal from '../components/AdminModal';
import LoadingState from '../../components/ui/LoadingState';
import type { AdminUser, PermissionInfo } from '../../types/admin';

const emptyCreateForm = {
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
};

function PermissionPicker({
  permissions,
  selected,
  onToggle,
}: {
  permissions: PermissionInfo[];
  selected: string[];
  onToggle: (slug: string) => void;
}) {
  return (
    <div className="admin-perm-grid">
      {permissions
        .filter((perm) => perm.slug !== 'manage_roles')
        .map((perm) => (
          <label key={perm.slug} className="admin-perm-item">
            <input
              type="checkbox"
              checked={selected.includes(perm.slug)}
              onChange={() => onToggle(perm.slug)}
            />
            <div>
              <strong>{perm.name}</strong>
              <span>{perm.description}</span>
            </div>
          </label>
        ))}
    </div>
  );
}

export default function UsersAdminPage() {
  const { isSuperAdmin } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [allPermissions, setAllPermissions] = useState<PermissionInfo[]>([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [editRole, setEditRole] = useState('normal');
  const [editPermissions, setEditPermissions] = useState<string[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [createRole, setCreateRole] = useState<'admin' | 'normal' | 'vip'>('admin');
  const [createPermissions, setCreatePermissions] = useState<string[]>(['view_admin']);
  const [creating, setCreating] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const usersRes = await fetchAdminUsers({
        role: roleFilter || undefined,
        search: search || undefined,
      });
      setUsers(usersRes.data);

      if (isSuperAdmin) {
        const rolesRes = await fetchRolesAndPermissions();
        setAllPermissions(Object.values(rolesRes.permissions).flat());
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [roleFilter, isSuperAdmin]);

  function openCreateModal() {
    setCreateForm(emptyCreateForm);
    setCreateRole('admin');
    setCreatePermissions(['view_admin']);
    setEditing(null);
    setCreateOpen(true);
  }

  function openEdit(user: AdminUser) {
    setEditing(user);
    setEditRole(user.role);
    setEditPermissions(user.permissions ?? []);
    setCreateOpen(false);
  }

  function closeCreateModal() {
    setCreateOpen(false);
    setCreateForm(emptyCreateForm);
  }

  function closeEditModal() {
    setEditing(null);
  }

  async function saveUser() {
    if (!editing) return;
    setSavingEdit(true);
    try {
      const payload: Parameters<typeof updateAdminUser>[1] = {
        role: editRole,
      };

      if (isSuperAdmin && editing.role === 'admin' && !editing.is_super_admin) {
        payload.permissions = editPermissions;
      }

      const updated = await updateAdminUser(editing.id, payload);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      closeEditModal();
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const result = await createAdminUser({
        ...createForm,
        role: createRole,
        permissions: createRole === 'admin' ? createPermissions : undefined,
      });
      setUsers((prev) => [result.data, ...prev]);
      closeCreateModal();
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  function togglePermission(slug: string, mode: 'edit' | 'create') {
    const setter = mode === 'edit' ? setEditPermissions : setCreatePermissions;
    setter((prev) => (prev.includes(slug) ? prev.filter((p) => p !== slug) : [...prev, slug]));
  }

  const canManageUser = (user: AdminUser) => {
    if (user.is_super_admin) return false;
    if (isSuperAdmin) return true;
    return user.role !== 'admin';
  };

  return (
    <div>
      <header className="admin-page-header">
        <div>
          <h1>Users</h1>
          <p>
            {isSuperAdmin
              ? 'Create accounts, assign roles, and set admin permissions per user.'
              : 'Manage normal and VIP contest users.'}
          </p>
        </div>
        {isSuperAdmin && (
          <button type="button" className="admin-btn admin-btn--primary" onClick={openCreateModal}>
            + Create user
          </button>
        )}
      </header>

      <div className="admin-actions" style={{ marginBottom: '1rem' }}>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: 8,
            background: '#0a0b0f',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#e2e8f0',
          }}
        >
          <option value="">All roles</option>
          <option value="admin">Admin</option>
          <option value="vip">VIP</option>
          <option value="normal">Normal</option>
        </select>
        <input
          placeholder="Search name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load()}
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: 8,
            background: '#0a0b0f',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#e2e8f0',
            minWidth: 220,
          }}
        />
        <button type="button" className="admin-btn admin-btn--ghost" onClick={load}>
          Search
        </button>
      </div>

      {error && <p style={{ color: '#f87171' }}>{error}</p>}

      {loading ? (
        <LoadingState label="Loading users" />
      ) : (
        <div className="admin-panel">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Participations</th>
                <th>Prizes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>
                    {user.is_super_admin ? (
                      <span className="admin-tag admin-tag--featured">Super admin</span>
                    ) : (
                      <span
                        className={`admin-tag admin-tag--${user.role === 'vip' ? 'vip' : 'active'}`}
                      >
                        {user.role}
                      </span>
                    )}
                  </td>
                  <td>{user.participations_count ?? 0}</td>
                  <td>{user.prizes_count ?? 0}</td>
                  <td>
                    {canManageUser(user) ? (
                      <button
                        type="button"
                        className="admin-btn admin-btn--ghost admin-btn--sm"
                        onClick={() => openEdit(user)}
                      >
                        Edit
                      </button>
                    ) : (
                      <span style={{ color: '#64748b', fontSize: '0.82rem' }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminModal
        open={createOpen}
        onClose={closeCreateModal}
        title="Create user"
        wide
        footer={
          <>
            <button type="button" className="admin-btn admin-btn--ghost" onClick={closeCreateModal}>
              Cancel
            </button>
            <button
              type="submit"
              form="create-user-form"
              className="admin-btn admin-btn--primary"
              disabled={creating}
            >
              {creating ? 'Creating…' : 'Create user'}
            </button>
          </>
        }
      >
        <form id="create-user-form" onSubmit={handleCreateUser} className="admin-form admin-form--modal">
          <div className="admin-form__row">
            <div className="field">
              <label>Name</label>
              <input
                value={createForm.name}
                onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>
            <div className="field">
              <label>Email</label>
              <input
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="field">
            <label>Role</label>
            <select
              value={createRole}
              onChange={(e) => setCreateRole(e.target.value as 'admin' | 'normal' | 'vip')}
            >
              <option value="admin">Admin (panel access)</option>
              <option value="normal">Normal (public contests)</option>
              <option value="vip">VIP (VIP + public contests)</option>
            </select>
          </div>

          <div className="admin-form__row">
            <div className="field">
              <label>Password</label>
              <input
                type="password"
                value={createForm.password}
                onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
                required
                minLength={8}
              />
            </div>
            <div className="field">
              <label>Confirm password</label>
              <input
                type="password"
                value={createForm.password_confirmation}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, password_confirmation: e.target.value }))
                }
                required
                minLength={8}
              />
            </div>
          </div>

          {createRole === 'admin' && (
            <div>
              <p className="admin-modal__section-label">Admin permissions</p>
              <PermissionPicker
                permissions={allPermissions}
                selected={createPermissions}
                onToggle={(slug) => togglePermission(slug, 'create')}
              />
            </div>
          )}
        </form>
      </AdminModal>

      <AdminModal
        open={Boolean(editing)}
        onClose={closeEditModal}
        title={editing ? `Edit ${editing.name}` : 'Edit user'}
        wide
        footer={
          editing?.is_super_admin ? (
            <button type="button" className="admin-btn admin-btn--ghost" onClick={closeEditModal}>
              Close
            </button>
          ) : (
            <>
              <button type="button" className="admin-btn admin-btn--ghost" onClick={closeEditModal}>
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--primary"
                onClick={saveUser}
                disabled={savingEdit}
              >
                {savingEdit ? 'Saving…' : 'Save changes'}
              </button>
            </>
          )
        }
      >
        {editing?.is_super_admin ? (
          <p style={{ color: '#94a3b8', margin: 0 }}>
            Super admin accounts cannot have roles or permissions changed here.
          </p>
        ) : (
          <>
            <div className="field" style={{ maxWidth: 320 }}>
              <label>Role</label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
                disabled={!isSuperAdmin && editRole === 'admin'}
              >
                <option value="normal">Normal</option>
                <option value="vip">VIP</option>
                {isSuperAdmin && <option value="admin">Admin</option>}
              </select>
            </div>

            {isSuperAdmin && editRole === 'admin' && (
              <div style={{ marginTop: '1.25rem' }}>
                <p className="admin-modal__section-label">Admin permissions</p>
                <PermissionPicker
                  permissions={allPermissions}
                  selected={editPermissions}
                  onToggle={(slug) => togglePermission(slug, 'edit')}
                />
              </div>
            )}
          </>
        )}
      </AdminModal>
    </div>
  );
}
