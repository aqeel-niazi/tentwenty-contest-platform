export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null) return '—';

  if (seconds < 60) return `${seconds}s`;

  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;

  return remainder > 0 ? `${minutes}m ${remainder}s` : `${minutes}m`;
}

/** Live contest timer display (MM:SS or H:MM:SS). */
export function formatElapsedTimer(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (value: number) => String(value).padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(secs)}`;
  }

  return `${pad(minutes)}:${pad(secs)}`;
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

/** Convert API ISO datetime to value for <input type="datetime-local"> (local timezone). */
export function isoToDatetimeLocal(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const pad = (n: number) => String(n).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Convert <input type="datetime-local"> value to ISO string for the API. */
export function datetimeLocalToIso(local: string): string {
  const date = new Date(local);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid date');
  }

  return date.toISOString();
}

export function contestStatus(contest: {
  is_open: boolean;
  has_ended: boolean;
}): { label: string; tone: 'open' | 'ended' | 'upcoming' } {
  if (contest.is_open) return { label: 'Live now', tone: 'open' };
  if (contest.has_ended) return { label: 'Ended', tone: 'ended' };
  return { label: 'Upcoming', tone: 'upcoming' };
}

export function contestAdminStatus(contest: {
  is_active: boolean;
  is_open: boolean;
  has_ended: boolean;
}): { label: string; tone: 'live' | 'scheduled' | 'closed' | 'inactive' } {
  if (!contest.is_active) return { label: 'Inactive', tone: 'inactive' };
  if (contest.is_open) return { label: 'Live', tone: 'live' };
  if (contest.has_ended) return { label: 'Closed', tone: 'closed' };
  return { label: 'Scheduled', tone: 'scheduled' };
}

export function participationOutcome(outcome?: 'won' | 'lost' | 'pending'): {
  label: string;
  variant: 'open' | 'ended' | 'upcoming' | 'vip';
} {
  if (outcome === 'won') return { label: 'Won', variant: 'vip' };
  if (outcome === 'lost') return { label: 'Lost', variant: 'ended' };
  return { label: 'Awaiting results', variant: 'upcoming' };
}

export function questionTypeLabel(type: string): string {
  return type.replace(/_/g, ' ');
}

export function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
