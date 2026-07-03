export type UserRole = 'admin' | 'vip' | 'normal';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_super_admin?: boolean;
}

export interface Contest {
  id: number;
  name: string;
  description: string | null;
  access_level: 'vip' | 'normal';
  starts_at: string;
  ends_at: string;
  prize_title: string;
  prize_description: string | null;
  is_active: boolean;
  is_featured?: boolean;
  display_weight?: number;
  is_open: boolean;
  has_ended: boolean;
  questions_count?: number;
  can_participate?: boolean;
  user_participation?: Participation;
}

export interface QuestionOption {
  id: number;
  text: string;
  order: number;
}

export interface Question {
  id: number;
  type: 'single_select' | 'multi_select' | 'true_false';
  text: string;
  points: number;
  order: number;
  options: QuestionOption[];
}

export interface Participation {
  id: number;
  contest_id: number;
  score: number;
  correct_answers_count?: number;
  duration_seconds?: number | null;
  status: 'in_progress' | 'submitted';
  submitted_at: string | null;
  is_winner?: boolean;
  outcome?: 'won' | 'lost' | 'pending';
  prize_title?: string | null;
  contest?: Contest;
}

export interface Prize {
  id: number;
  prize_title: string;
  prize_description: string | null;
  winning_score: number;
  winning_correct_answers_count?: number | null;
  winning_duration_seconds?: number | null;
  awarded_at: string;
  contest?: Contest;
}

export interface LeaderboardEntry {
  rank: number;
  score: number;
  correct_answers_count: number;
  duration_seconds: number | null;
  submitted_at: string | null;
  user: { id: number; name: string };
  is_winner: boolean;
}

export interface UserContestStats {
  joined: number;
  won: number;
  lost: number;
  pending: number;
}

export interface PaginatedMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}
