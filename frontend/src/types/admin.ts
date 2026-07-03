export type PermissionSlug =
  | 'view_admin'
  | 'manage_contests'
  | 'manage_questions'
  | 'manage_prizes'
  | 'manage_users'
  | 'manage_roles'
  | 'manage_settings';

export interface AdminContest {
  id: number;
  name: string;
  description: string | null;
  access_level: 'vip' | 'normal';
  starts_at: string;
  ends_at: string;
  closed_at?: string | null;
  prize_title: string;
  prize_description: string | null;
  is_active: boolean;
  is_featured: boolean;
  display_weight: number;
  is_open: boolean;
  has_ended: boolean;
  questions_count?: number;
  participations_count?: number;
  questions?: AdminQuestion[];
  prize?: AdminPrize | null;
  created_at: string;
}

export interface AdminQuestion {
  id: number;
  contest_id: number;
  type: 'single_select' | 'multi_select' | 'true_false';
  text: string;
  points: number;
  order: number;
  options: AdminQuestionOption[];
}

export interface AdminQuestionOption {
  id?: number;
  text: string;
  is_correct: boolean;
  order?: number;
}

export interface AdminPrize {
  id: number;
  prize_title: string;
  prize_description: string | null;
  winning_score: number;
  winning_correct_answers_count?: number | null;
  winning_duration_seconds?: number | null;
  awarded_at: string;
  participation_id: number;
  user?: { id: number; name: string; email: string; role: string };
  contest?: AdminContest;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'vip' | 'normal';
  is_super_admin?: boolean;
  permissions?: string[];
  participations_count?: number;
  prizes_count?: number;
  created_at: string;
}

export interface DashboardStats {
  users_total: number;
  contests_total: number;
  contests_active: number;
  contests_featured: number;
  participations_total: number;
  prizes_awarded: number;
  mail_ready?: boolean;
  mail_issues?: string[];
  mail_alarm?: boolean;
  mail_alarm_unread?: number;
}

export interface PlatformSettings {
  system_notifications_enabled: boolean;
  email_notifications_enabled: boolean;
  mail_mailer: string | null;
  mail_host: string | null;
  mail_port: number | null;
  mail_username: string | null;
  mail_encryption: string | null;
  mail_from_address: string | null;
  mail_from_name: string | null;
  mail_password_set: boolean;
  mail_ready: boolean;
  mail_issues: string[];
}

export interface RoleInfo {
  value: string;
  label: string;
  permissions: string[];
  description: string;
}

export interface PermissionInfo {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  group: string;
}

export interface PaginatedMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}
