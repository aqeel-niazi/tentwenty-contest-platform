import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { closeContest, deleteContest, fetchAdminContests } from '../../api/admin';
import { getErrorMessage } from '../../api/client';
import LoadingState from '../../components/ui/LoadingState';
import { contestAdminStatus } from '../../utils/format';
import type { AdminContest } from '../../types/admin';

export default function ContestsAdminPage() {
  const [contests, setContests] = useState<AdminContest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const response = await fetchAdminContests();
      setContests(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(id: number, name: string) {
    if (!confirm(`Delete contest "${name}"? This cannot be undone.`)) return;
    try {
      await deleteContest(id);
      setContests((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      alert(getErrorMessage(err));
    }
  }

  async function handleClose(contest: AdminContest) {
    if (
      !confirm(
        `Close "${contest.name}" now?\n\nThis will stop new entries and submissions, award the prize to the current top-ranked participant, and cannot be undone without rescheduling the contest.`,
      )
    ) {
      return;
    }

    try {
      const result = await closeContest(contest.id);
      setContests((prev) =>
        prev.map((item) => (item.id === contest.id ? result.data : item)),
      );
    } catch (err) {
      alert(getErrorMessage(err));
    }
  }

  return (
    <div>
      <header className="admin-page-header">
        <div>
          <h1>Contests</h1>
          <p>Create contests, set prizes, control visibility and display weight.</p>
        </div>
        <Link to="/admin/contests/new" className="admin-btn admin-btn--primary">
          + New contest
        </Link>
      </header>

      {error && <p style={{ color: '#f87171' }}>{error}</p>}
      {loading ? (
        <LoadingState label="Loading contests" />
      ) : (
        <div className="admin-panel">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Access</th>
                <th>Status</th>
                <th>Featured</th>
                <th>Weight</th>
                <th>Questions</th>
                <th>Participants</th>
                <th>Prize</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {contests.map((contest) => {
                const status = contestAdminStatus(contest);

                return (
                <tr key={contest.id}>
                  <td>
                    <strong style={{ color: '#f1f5f9' }}>{contest.name}</strong>
                  </td>
                  <td>
                    <span className={`admin-tag admin-tag--${contest.access_level}`}>
                      {contest.access_level}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`admin-tag admin-tag--${status.tone}`}
                    >
                      {status.label}
                    </span>
                  </td>
                  <td>
                    {contest.is_featured ? (
                      <span className="admin-tag admin-tag--featured">Yes</span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>{contest.display_weight}</td>
                  <td>{contest.questions_count ?? 0}</td>
                  <td>{contest.participations_count ?? 0}</td>
                  <td>{contest.prize_title}</td>
                  <td>
                    <div className="admin-actions">
                      <Link
                        to={`/admin/contests/${contest.id}`}
                        className="admin-btn admin-btn--ghost admin-btn--sm"
                      >
                        Edit
                      </Link>
                      <Link
                        to={`/admin/contests/${contest.id}/questions`}
                        className="admin-btn admin-btn--ghost admin-btn--sm"
                      >
                        Questions
                      </Link>
                      {!contest.has_ended && (
                        <button
                          type="button"
                          className="admin-btn admin-btn--warning admin-btn--sm"
                          onClick={() => handleClose(contest)}
                        >
                          Close now
                        </button>
                      )}
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger admin-btn--sm"
                        onClick={() => handleDelete(contest.id, contest.name)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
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
