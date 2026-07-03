import { api } from './client';
import type {
  Contest,
  LeaderboardEntry,
  PaginatedMeta,
  Participation,
  Prize,
  Question,
  User,
  UserContestStats,
} from '../types';

export async function login(email: string, password: string) {
  const { data } = await api.post<{ user: User; token: string }>('/auth/login', {
    email,
    password,
  });
  return data;
}

export async function register(
  name: string,
  email: string,
  password: string,
  password_confirmation: string,
) {
  const { data } = await api.post<{ user: User; token: string }>('/auth/register', {
    name,
    email,
    password,
    password_confirmation,
  });
  return data;
}

export async function logout() {
  await api.post('/auth/logout');
}

export async function fetchMe() {
  const { data } = await api.get<{ user: User; permissions: string[] }>('/auth/me');
  return data;
}

export async function fetchContests(page = 1) {
  const { data } = await api.get<{ data: Contest[]; meta: PaginatedMeta }>('/contests', {
    params: { page },
  });
  return data;
}

export async function fetchContest(id: number) {
  const { data } = await api.get<{ data: Contest }>(`/contests/${id}`);
  return data.data;
}

export async function joinContest(id: number) {
  const { data } = await api.post<{ data: Participation; message: string }>(
    `/contests/${id}/join`,
  );
  return data;
}

export async function fetchContestQuestions(id: number) {
  const { data } = await api.get<{
    participation_id: number;
    started_at: string;
    data: Question[];
  }>(`/contests/${id}/questions`);
  return data;
}

export async function submitContest(
  id: number,
  answers: { question_id: number; option_ids: number[] }[],
) {
  const { data } = await api.post<{ data: Participation; message: string }>(
    `/contests/${id}/submit`,
    { answers },
  );
  return data;
}

export async function fetchLeaderboard(id: number) {
  const { data } = await api.get<{ data: LeaderboardEntry[] }>(`/contests/${id}/leaderboard`);
  return data.data;
}

export async function fetchUserStats() {
  const { data } = await api.get<{ data: UserContestStats }>('/user/stats');
  return data.data;
}

export async function fetchHistory(page = 1) {
  const { data } = await api.get<{ data: Participation[]; meta: PaginatedMeta }>('/user/history', {
    params: { page },
  });
  return data;
}

export async function fetchInProgress() {
  const { data } = await api.get<{ data: Participation[] }>('/user/in-progress');
  return data.data;
}

export async function fetchPrizes(page = 1) {
  const { data } = await api.get<{ data: Prize[]; meta: PaginatedMeta }>('/user/prizes', {
    params: { page },
  });
  return data;
}
