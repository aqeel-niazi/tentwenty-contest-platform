import { api } from './client';
import type {
  AdminContest,
  AdminPrize,
  AdminQuestion,
  AdminUser,
  DashboardStats,
  PaginatedMeta,
  PermissionInfo,
  PlatformSettings,
  RoleInfo,
} from '../types/admin';

export async function fetchDashboard() {
  const { data } = await api.get<{ data: DashboardStats }>('/admin/dashboard');
  return data.data;
}

export async function fetchAdminContests(page = 1) {
  const { data } = await api.get<{ data: AdminContest[]; meta: PaginatedMeta }>('/admin/contests', {
    params: { page },
  });
  return data;
}

export async function fetchAdminContest(id: number) {
  const { data } = await api.get<{ data: AdminContest }>(`/admin/contests/${id}`);
  return data.data;
}

export async function createContest(payload: Partial<AdminContest>) {
  const { data } = await api.post<{ data: AdminContest }>('/admin/contests', payload);
  return data.data;
}

export async function updateContest(id: number, payload: Partial<AdminContest>) {
  const { data } = await api.put<{ data: AdminContest }>(`/admin/contests/${id}`, payload);
  return data.data;
}

export async function deleteContest(id: number) {
  await api.delete(`/admin/contests/${id}`);
}

export async function closeContest(id: number) {
  const { data } = await api.post<{ data: AdminContest; message: string }>(
    `/admin/contests/${id}/close`,
  );
  return data;
}

export async function fetchAdminQuestions(contestId: number) {
  const { data } = await api.get<{ data: AdminQuestion[] }>(
    `/admin/contests/${contestId}/questions`,
  );
  return data.data;
}

export async function createQuestion(
  contestId: number,
  payload: {
    type: string;
    text: string;
    points: number;
    options: { text: string; is_correct: boolean }[];
  },
) {
  const { data } = await api.post<{ data: AdminQuestion }>(
    `/admin/contests/${contestId}/questions`,
    payload,
  );
  return data.data;
}

export async function updateQuestion(
  contestId: number,
  questionId: number,
  payload: Partial<{
    type: string;
    text: string;
    points: number;
    options: { text: string; is_correct: boolean }[];
  }>,
) {
  const { data } = await api.put<{ data: AdminQuestion }>(
    `/admin/contests/${contestId}/questions/${questionId}`,
    payload,
  );
  return data.data;
}

export async function deleteQuestion(contestId: number, questionId: number) {
  await api.delete(`/admin/contests/${contestId}/questions/${questionId}`);
}

export async function fetchAdminPrizes(page = 1) {
  const { data } = await api.get<{ data: AdminPrize[]; meta: PaginatedMeta }>('/admin/prizes', {
    params: { page },
  });
  return data;
}

export async function updatePrize(
  id: number,
  payload: { prize_title?: string; prize_description?: string | null },
) {
  const { data } = await api.put<{ data: AdminPrize }>(`/admin/prizes/${id}`, payload);
  return data.data;
}

export async function awardPrize(payload: {
  contest_id: number;
  user_id: number;
  prize_title: string;
  prize_description?: string;
}) {
  const { data } = await api.post<{ data: AdminPrize }>('/admin/prizes', payload);
  return data.data;
}

export async function revokePrize(id: number) {
  await api.delete(`/admin/prizes/${id}`);
}

export async function recalculatePrize(contestId: number) {
  const { data } = await api.post<{ data: AdminPrize | null; message: string }>(
    `/admin/contests/${contestId}/prizes/recalculate`,
  );
  return data;
}

export async function fetchAdminUsers(params?: { page?: number; role?: string; search?: string }) {
  const { data } = await api.get<{ data: AdminUser[]; meta: PaginatedMeta }>('/admin/users', {
    params,
  });
  return data;
}

export async function createAdminUser(payload: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  role?: 'admin' | 'normal' | 'vip';
  permissions?: string[];
}) {
  const { data } = await api.post<{ data: AdminUser; message: string }>('/admin/users', payload);
  return data;
}

export async function updateAdminUser(
  id: number,
  payload: Partial<{ name: string; email: string; role: string; permissions: string[] }>,
) {
  const { data } = await api.put<{ data: AdminUser }>(`/admin/users/${id}`, payload);
  return data.data;
}

export async function fetchRolesAndPermissions() {
  const { data } = await api.get<{
    data: {
      permissions: Record<string, PermissionInfo[]>;
      roles: RoleInfo[];
    };
  }>('/admin/roles');
  return data.data;
}

export async function updateAdminRolePermissions(permissions: string[]) {
  const { data } = await api.put<{ data: { role: string; permissions: string[] } }>(
    '/admin/roles/admin/permissions',
    { permissions },
  );
  return data.data;
}

export async function fetchMyPermissions() {
  const { data } = await api.get<{ data: { permissions: string[] } }>('/admin/permissions/me');
  return data.data.permissions;
}

export async function fetchPlatformSettings() {
  const { data } = await api.get<{ data: PlatformSettings }>('/admin/settings');
  return data.data;
}

export async function updatePlatformSettings(payload: Partial<PlatformSettings> & { mail_password?: string }) {
  const { data } = await api.put<{ data: PlatformSettings; message: string }>('/admin/settings', payload);
  return data;
}
