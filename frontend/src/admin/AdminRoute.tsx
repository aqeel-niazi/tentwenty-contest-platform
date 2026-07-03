import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingState from '../components/ui/LoadingState';
import type { PermissionSlug } from '../types/admin';
import type { ReactNode } from 'react';

interface AdminRouteProps {
  children: ReactNode;
  permission?: PermissionSlug;
  superAdminOnly?: boolean;
}

export default function AdminRoute({
  children,
  permission = 'view_admin',
  superAdminOnly = false,
}: AdminRouteProps) {
  const { loading, isGuest, isAdmin, isSuperAdmin, hasPermission } = useAuth();

  if (loading) return <LoadingState label="Loading admin" />;
  if (isGuest || !isAdmin) return <Navigate to="/admin/login" replace />;
  if (superAdminOnly && !isSuperAdmin) return <Navigate to="/admin" replace />;
  if (!hasPermission(permission)) return <Navigate to="/admin" replace />;

  return children;
}
