import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchHistory, fetchInProgress, fetchPrizes } from '../api/contests';
import { getErrorMessage } from '../api/client';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import PageHeader from '../components/ui/PageHeader';
import { formatDate, formatDuration, participationOutcome } from '../utils/format';
import type { Participation, Prize } from '../types';

export function InProgressPage() {
  const [items, setItems] = useState<Participation[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInProgress()
      .then(setItems)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (error) return <Alert variant="error">{error}</Alert>;

  return (
    <div>
      <PageHeader
        eyebrow="Your queue"
        title="In progress"
        description="Contests you have joined but not yet submitted."
      />

      {loading ? (
        <p className="muted">Loading…</p>
      ) : items.length === 0 ? (
        <EmptyState
          title="Nothing in progress"
          description="Join a contest from the homepage to get started."
          action={
            <Link to="/" className="btn btn--primary btn--sm">
              Browse contests
            </Link>
          }
        />
      ) : (
        <div className="grid">
          {items.map((item) => (
            <article key={item.id} className="card card--interactive card--accent-open">
              <h2 className="card__title">{item.contest?.name}</h2>
              <p className="card__desc">You have unanswered questions waiting.</p>
              <div className="card__footer">
                <span className="muted" style={{ fontSize: '0.82rem' }}>
                  Draft saved
                </span>
                <Link to={`/contests/${item.contest_id}/play`} className="btn btn--primary btn--sm">
                  Resume
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function HistoryPage() {
  const [items, setItems] = useState<Participation[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory()
      .then((response) => setItems(response.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (error) return <Alert variant="error">{error}</Alert>;

  return (
    <div>
      <PageHeader
        eyebrow="Past results"
        title="Contest history"
        description="Every contest you have completed, whether you won, and how you scored."
      />

      {loading ? (
        <p className="muted">Loading…</p>
      ) : items.length === 0 ? (
        <EmptyState
          title="No history yet"
          description="Complete a contest to see your results here."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Contest</th>
                <th>Result</th>
                <th>Performance</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const outcome = participationOutcome(item.outcome);

                return (
                <tr key={item.id} className={item.outcome === 'won' ? 'winner' : undefined}>
                  <td>
                    <Link to={`/contests/${item.contest_id}`}>{item.contest?.name}</Link>
                    {item.outcome === 'won' && item.prize_title && (
                      <div className="muted" style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
                        Won: {item.prize_title}
                      </div>
                    )}
                  </td>
                  <td>
                    <Badge variant={outcome.variant}>{outcome.label}</Badge>
                  </td>
                  <td>
                    {item.correct_answers_count ?? '—'} correct ·{' '}
                    {formatDuration(item.duration_seconds)} ·{' '}
                    <span style={{ fontFamily: 'var(--mono)', fontWeight: 500 }}>
                      {item.score} pts
                    </span>
                  </td>
                  <td>{item.submitted_at ? formatDate(item.submitted_at) : '—'}</td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function PrizesPage() {
  const [items, setItems] = useState<Prize[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPrizes()
      .then((response) => setItems(response.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (error) return <Alert variant="error">{error}</Alert>;

  return (
    <div>
      <PageHeader
        eyebrow="Your wins"
        title="Prizes"
        description="Rewards earned by topping the leaderboard."
      />

      {loading ? (
        <p className="muted">Loading…</p>
      ) : items.length === 0 ? (
        <EmptyState
          title="No prizes yet"
          description="Score highest in a contest to claim the prize."
        />
      ) : (
        <div className="grid">
          {items.map((prize) => (
            <article key={prize.id} className="card prize-card card--accent-vip">
              <p className="page-header__eyebrow" style={{ marginBottom: '0.35rem' }}>
                You won
              </p>
              <h2 className="card__title">{prize.prize_title}</h2>
              <p className="card__desc">
                {prize.prize_description || 'No additional prize details were provided.'}
              </p>
              <ul className="meta-row">
                <li>
                  <strong>Contest</strong>
                  <span className="value">{prize.contest?.name ?? '—'}</span>
                </li>
                <li>
                  <strong>Your result</strong>
                  <span className="value">
                    {prize.winning_correct_answers_count ?? '—'} correct ·{' '}
                    {formatDuration(prize.winning_duration_seconds)} · {prize.winning_score} pts
                  </span>
                </li>
                <li>
                  <strong>Awarded</strong>
                  <span className="value">{formatDate(prize.awarded_at)}</span>
                </li>
              </ul>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
