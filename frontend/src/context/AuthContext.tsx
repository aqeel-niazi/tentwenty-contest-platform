import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  fetchMe,
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
} from '../api/contests';
import { getErrorMessage } from '../api/client';
import type { PermissionSlug } from '../types/admin';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  permissions: string[];
  loading: boolean;
  isGuest: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  hasPermission: (permission: PermissionSlug | string) => boolean;
  login: (email: string, password: string) => Promise<{ user: User; permissions: string[] }>;
  register: (name: string, email: string, password: string, confirmation: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((session: { user: User; permissions: string[] }) => {
    setUser(session.user);
    setPermissions(session.permissions);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      setUser(null);
      setPermissions([]);
      return;
    }
    try {
      const session = await fetchMe();
      applySession(session);
    } catch {
      localStorage.removeItem('auth_token');
      setUser(null);
      setPermissions([]);
    }
  }, [applySession]);

  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiLogin(email, password);
      localStorage.setItem('auth_token', data.token);
      const session = await fetchMe();
      applySession(session);
      return session;
    },
    [applySession],
  );

  const register = useCallback(
    async (name: string, email: string, password: string, confirmation: string) => {
      const data = await apiRegister(name, email, password, confirmation);
      localStorage.setItem('auth_token', data.token);
      await refreshUser();
    },
    [refreshUser],
  );

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } catch (error) {
      console.error(getErrorMessage(error));
    } finally {
      localStorage.removeItem('auth_token');
      setUser(null);
      setPermissions([]);
    }
  }, []);

  const hasPermission = useCallback(
    (permission: PermissionSlug | string) =>
      user?.is_super_admin === true || permissions.includes(permission),
    [permissions, user?.is_super_admin],
  );

  const value = useMemo(
    () => ({
      user,
      permissions,
      loading,
      isGuest: !user,
      isAdmin: user?.role === 'admin',
      isSuperAdmin: user?.is_super_admin === true,
      hasPermission,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, permissions, loading, hasPermission, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
