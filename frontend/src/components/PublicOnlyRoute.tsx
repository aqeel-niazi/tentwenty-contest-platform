import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingState from '../components/ui/LoadingState';
import type { ReactNode } from 'react';

/** Keeps admins out of the public contest site. */
export default function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { loading, isAdmin, hasPermission } = useAuth();

  if (loading) return <LoadingState label="Loading" />;
  if (isAdmin && hasPermission('view_admin')) {
    return <Navigate to="/admin" replace />;
  }

  return children;
}
