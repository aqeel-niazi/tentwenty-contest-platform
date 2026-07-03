import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ContestsPage from './pages/ContestsPage';
import ContestDetailPage from './pages/ContestDetailPage';
import ContestPlayPage from './pages/ContestPlayPage';
import { HistoryPage, InProgressPage, PrizesPage } from './pages/UserPages';
import AdminLayout from './admin/AdminLayout';
import AdminRoute from './admin/AdminRoute';
import AdminLoginPage from './admin/pages/AdminLoginPage';
import DashboardPage from './admin/pages/DashboardPage';
import ContestsAdminPage from './admin/pages/ContestsAdminPage';
import ContestFormPage from './admin/pages/ContestFormPage';
import ContestQuestionsPage from './admin/pages/ContestQuestionsPage';
import PrizesAdminPage from './admin/pages/PrizesAdminPage';
import UsersAdminPage from './admin/pages/UsersAdminPage';
import RolesAdminPage from './admin/pages/RolesAdminPage';
import SettingsAdminPage from './admin/pages/SettingsAdminPage';
import LoadingState from './components/ui/LoadingState';
import type { ReactNode } from 'react';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isGuest, loading } = useAuth();
  if (loading) return <LoadingState label="Loading" />;
  if (isGuest) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/admin/login" element={<AdminLoginPage />} />

      <Route
        element={
          <PublicOnlyRoute>
            <Layout />
          </PublicOnlyRoute>
        }
      >
        <Route path="/" element={<ContestsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/contests/:id" element={<ContestDetailPage />} />
        <Route
          path="/contests/:id/play"
          element={
            <ProtectedRoute>
              <ContestPlayPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/in-progress"
          element={
            <ProtectedRoute>
              <InProgressPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <HistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/prizes"
          element={
            <ProtectedRoute>
              <PrizesPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route
          path="contests"
          element={
            <AdminRoute permission="manage_contests">
              <ContestsAdminPage />
            </AdminRoute>
          }
        />
        <Route
          path="contests/new"
          element={
            <AdminRoute permission="manage_contests">
              <ContestFormPage />
            </AdminRoute>
          }
        />
        <Route
          path="contests/:id"
          element={
            <AdminRoute permission="manage_contests">
              <ContestFormPage />
            </AdminRoute>
          }
        />
        <Route
          path="contests/:id/questions"
          element={
            <AdminRoute permission="manage_questions">
              <ContestQuestionsPage />
            </AdminRoute>
          }
        />
        <Route
          path="prizes"
          element={
            <AdminRoute permission="manage_prizes">
              <PrizesAdminPage />
            </AdminRoute>
          }
        />
        <Route
          path="users"
          element={
            <AdminRoute permission="manage_users">
              <UsersAdminPage />
            </AdminRoute>
          }
        />
        <Route
          path="roles"
          element={
            <AdminRoute superAdminOnly>
              <RolesAdminPage />
            </AdminRoute>
          }
        />
        <Route
          path="settings"
          element={
            <AdminRoute permission="manage_settings">
              <SettingsAdminPage />
            </AdminRoute>
          }
        />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
