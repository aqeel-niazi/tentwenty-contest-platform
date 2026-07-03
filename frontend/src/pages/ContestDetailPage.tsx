import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { fetchContest, fetchLeaderboard, joinContest } from '../api/contests';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import LoadingState from '../components/ui/LoadingState';
import { contestStatus, formatDate, formatDuration, initials } from '../utils/format';
import type { Contest, LeaderboardEntry } from '../types';

export default function ContestDetailPage() {
  const { id } = useParams();
  const contestId = Number(id);
  const { isGuest } = useAuth();
  const navigate = useNavigate();
  const [contest, setContest] = useState<Contest | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    Promise.all([fetchContest(contestId), fetchLeaderboard(contestId)])
      .then(([contestData, leaderboardData]) => {
        setContest(contestData);
        setLeaderboard(leaderboardData);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [contestId]);

  async function handleJoin() {
    setJoining(true);
    setError('');
    try {
      await joinContest(contestId);
      setMessage('You are in. Loading questions…');
      setTimeout(() => navigate(`/contests/${contestId}/play`), 500);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setJoining(false);
    }
  }

  if (loading) return <LoadingState label="Loading contest" />;
  if (!contest) return <Alert variant="error">{error || 'Contest not found.'}</Alert>;

  const participation = contest.user_participation;
  const status = contestStatus(contest);
  const canJoin = !isGuest && contest.can_participate && contest.is_open && !participation;
  const canContinue =
    !isGuest && participation?.status === 'in_progress' && contest.is_open;

  return (
    <div>
      <Link to="/" className="back-link">
        ← All contests
      </Link>

      <div className="detail-grid">
        <div>
          <div className="card card--wide">
            <div className="card__top">
              <div>
                <p className="page-header__eyebrow" style={{ marginBottom: '0.5rem' }}>
                  Contest #{contest.id}
                </p>
                <h1 className="page-header__title" style={{ fontSize: '1.75rem' }}>
                  {contest.name}
                </h1>
              </div>
              <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                <Badge variant={contest.access_level}>{contest.access_level}</Badge>
                <Badge variant={status.tone}>{status.label}</Badge>
              </div>
            </div>

            <p className="card__desc">{contest.description}</p>

            {(canJoin || canContinue) && (
              <Alert variant="info">
                Ranking uses correct answers first, then how fast you finish. A live timer starts
                when you join.
              </Alert>
            )}

            {error && <Alert variant="error">{error}</Alert>}
            {message && <Alert variant="success">{message}</Alert>}

            {isGuest && (
              <Alert variant="info">
                Sign in to join this contest and compete for the prize.
              </Alert>
            )}

            {!isGuest && !contest.can_participate && (
              <Alert variant="warning">
                Your account does not have access to participate in this contest.
              </Alert>
            )}

            {participation?.status === 'submitted' && (
              <Alert variant="success">
                You finished with {participation.correct_answers_count ?? '—'} correct answers,{' '}
                {participation.score} points, in {formatDuration(participation.duration_seconds)}.
              </Alert>
            )}

            <div className="card__footer" style={{ borderTop: 'none', paddingTop: 0 }}>
              {canJoin && (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={handleJoin}
                  disabled={joining}
                >
                  {joining ? 'Joining…' : 'Join contest'}
                </button>
              )}
              {canContinue && (
                <Link to={`/contests/${contestId}/play`} className="btn btn--primary">
                  Continue playing
                </Link>
              )}
              {!canJoin && !canContinue && !isGuest && participation?.status !== 'submitted' && (
                <span className="muted">This contest is not open for new entries.</span>
              )}
            </div>
          </div>

          <section className="card card--wide">
            <h2 className="card__title" style={{ marginBottom: '0.35rem' }}>
              Leaderboard
            </h2>
            <p className="muted" style={{ marginBottom: '1rem', fontSize: '0.88rem' }}>
              Ranked by correct answers, then fastest completion time.
            </p>
            {leaderboard.length === 0 ? (
              <p className="muted">No one has submitted yet. Be the first.</p>
            ) : (
              <ul className="rank-list">
                {leaderboard.map((entry) => (
                  <li
                    key={entry.rank}
                    className={`rank-item ${entry.is_winner ? 'rank-item--winner' : ''}`}
                  >
                    <span className="rank-item__pos">{entry.rank}</span>
                    <span className="rank-item__avatar">{initials(entry.user.name)}</span>
                    <div className="rank-item__body">
                      <div className="rank-item__name">
                        {entry.user.name}
                        {entry.is_winner && ' · Winner'}
                      </div>
                      <div className="rank-item__time">
                        {entry.correct_answers_count} correct · {formatDuration(entry.duration_seconds)}
                      </div>
                    </div>
                    <span className="rank-item__score">{entry.score} pts</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="detail-panel">
          <div className="detail-stat">
            <div className="detail-stat__label">Prize</div>
            <div className="detail-stat__value">{contest.prize_title}</div>
          </div>
          <div className="detail-stat">
            <div className="detail-stat__label">Prize details</div>
            <div className="detail-stat__value" style={{ fontWeight: 400, color: 'var(--text-muted)' }}>
              {contest.prize_description || '—'}
            </div>
          </div>
          <div className="detail-stat">
            <div className="detail-stat__label">Questions</div>
            <div className="detail-stat__value">{contest.questions_count ?? 0}</div>
          </div>
          <div className="detail-stat">
            <div className="detail-stat__label">Opens</div>
            <div className="detail-stat__value">{formatDate(contest.starts_at)}</div>
          </div>
          <div className="detail-stat">
            <div className="detail-stat__label">Closes</div>
            <div className="detail-stat__value">{formatDate(contest.ends_at)}</div>
          </div>
        </aside>
      </div>
    </div>
  );
}
