import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchContests, fetchUserStats } from '../api/contests';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import LoadingState from '../components/ui/LoadingState';
import PageHeader from '../components/ui/PageHeader';
import { contestStatus } from '../utils/format';
import type { Contest, UserContestStats } from '../types';

function contestCardClass(contest: Contest): string {
  const status = contestStatus(contest);
  const base = 'card card--interactive';
  if (contest.access_level === 'vip') return `${base} card--accent-vip`;
  if (status.tone === 'open') return `${base} card--accent-open`;
  if (status.tone === 'ended') return `${base} card--accent-ended`;
  return base;
}

export default function ContestsPage() {
  const { isGuest } = useAuth();
  const [contests, setContests] = useState<Contest[]>([]);
  const [stats, setStats] = useState<UserContestStats | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const requests: [Promise<{ data: Contest[] }>, Promise<UserContestStats> | null] = [
      fetchContests(),
      isGuest ? null : fetchUserStats(),
    ];

    Promise.all([
      requests[0],
      requests[1] ?? Promise.resolve(null),
    ])
      .then(([contestsResponse, statsResponse]) => {
        setContests(contestsResponse.data);
        setStats(statsResponse);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [isGuest]);

  if (loading) return <LoadingState label="Loading contests" />;
  if (error) return <Alert variant="error">{error}</Alert>;

  return (
    <div>
      {!isGuest && stats && (
        <div className="player-stats">
          <article className="card player-stat-card">
            <p className="player-stat-card__label">Joined</p>
            <p className="player-stat-card__value">{stats.joined}</p>
            <p className="player-stat-card__hint">Contests entered</p>
          </article>
          <article className="card player-stat-card player-stat-card--won">
            <p className="player-stat-card__label">Won</p>
            <p className="player-stat-card__value">{stats.won}</p>
            <p className="player-stat-card__hint">Prizes claimed</p>
          </article>
          <article className="card player-stat-card player-stat-card--lost">
            <p className="player-stat-card__label">Lost</p>
            <p className="player-stat-card__value">{stats.lost}</p>
            <p className="player-stat-card__hint">Finished without winning</p>
          </article>
        </div>
      )}

      <PageHeader
        eyebrow="Compete & win"
        title="Active contests"
        description={
          isGuest
            ? 'Browse open challenges. Sign in when you are ready to play.'
            : 'Join a contest, answer the questions, and climb the leaderboard.'
        }
      />

      {isGuest && (
        <Alert variant="info">
          You are browsing as a guest. Create an account to participate.
        </Alert>
      )}

      {contests.length === 0 ? (
        <EmptyState
          title="No contests yet"
          description="Check back soon — new challenges are added regularly."
        />
      ) : (
        <div className="grid">
          {contests.map((contest) => {
            const status = contestStatus(contest);
            return (
              <article key={contest.id} className={contestCardClass(contest)}>
                <div className="card__top">
                  <h2 className="card__title">{contest.name}</h2>
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <Badge variant={contest.access_level}>{contest.access_level}</Badge>
                    <Badge variant={status.tone}>{status.label}</Badge>
                    {contest.is_featured && <Badge variant="open">Featured</Badge>}
                  </div>
                </div>

                <p className="card__desc">{contest.description}</p>

                <ul className="meta-row">
                  <li>
                    <strong>Prize</strong>
                    <span className="value">{contest.prize_title}</span>
                  </li>
                  <li>
                    <strong>Questions</strong>
                    <span className="value">{contest.questions_count ?? 0}</span>
                  </li>
                </ul>

                {contest.user_participation && (
                  <p className="participation-note">
                    {contest.user_participation.status === 'submitted'
                      ? `Completed — scored ${contest.user_participation.score} pts`
                      : 'In progress — finish before it closes'}
                  </p>
                )}

                <div className="card__footer">
                  <span className="muted" style={{ fontSize: '0.82rem' }}>
                    {contest.is_open ? 'Accepting entries' : 'View only'}
                  </span>
                  <Link to={`/contests/${contest.id}`} className="btn btn--primary btn--sm">
                    {contest.user_participation?.status === 'in_progress'
                      ? 'Continue'
                      : 'View details'}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
