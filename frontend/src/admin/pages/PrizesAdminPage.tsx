import { type FormEvent, useEffect, useState } from 'react';
import { fetchAdminPrizes, revokePrize, updatePrize } from '../../api/admin';
import { getErrorMessage } from '../../api/client';
import LoadingState from '../../components/ui/LoadingState';
import { formatDate, formatDuration } from '../../utils/format';
import type { AdminPrize } from '../../types/admin';

export default function PrizesAdminPage() {
  const [prizes, setPrizes] = useState<AdminPrize[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<AdminPrize | null>(null);
  const [form, setForm] = useState({ prize_title: '', prize_description: '' });

  async function load() {
    setLoading(true);
    try {
      const response = await fetchAdminPrizes();
      setPrizes(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function startEdit(prize: AdminPrize) {
    setEditing(prize);
    setForm({
      prize_title: prize.prize_title,
      prize_description: prize.prize_description ?? '',
    });
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    try {
      const updated = await updatePrize(editing.id, form);
      setPrizes((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setEditing(null);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  }

  async function handleRevoke(id: number) {
    if (!confirm('Revoke this prize award?')) return;
    try {
      await revokePrize(id);
      setPrizes((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert(getErrorMessage(err));
    }
  }

  return (
    <div>
      <header className="admin-page-header">
        <div>
          <h1>Prizes</h1>
          <p>
            View awarded prizes, edit prize details, or revoke awards. Use contest question
            pages to recalculate winners by correct answers and completion time.
          </p>
        </div>
      </header>

      {error && <p style={{ color: '#f87171' }}>{error}</p>}

      {editing && (
        <div className="admin-panel" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
          <h2 style={{ margin: '0 0 1rem', color: '#e2e8f0', fontSize: '0.95rem' }}>
            Edit prize — {editing.contest?.name}
          </h2>
          <form onSubmit={handleSave} className="admin-form">
            <div className="field">
              <label>Prize title</label>
              <input
                value={form.prize_title}
                onChange={(e) => setForm((p) => ({ ...p, prize_title: e.target.value }))}
                required
              />
            </div>
            <div className="field">
              <label>Description</label>
              <textarea
                value={form.prize_description}
                onChange={(e) => setForm((p) => ({ ...p, prize_description: e.target.value }))}
              />
            </div>
            <div className="admin-actions">
              <button type="submit" className="admin-btn admin-btn--primary">
                Save
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--ghost"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading prizes" />
      ) : (
        <div className="admin-panel">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Contest</th>
                <th>Winner</th>
                <th>Prize won</th>
                <th>Winning result</th>
                <th>Awarded</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {prizes.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ color: '#64748b' }}>
                    No prizes awarded yet.
                  </td>
                </tr>
              ) : (
                prizes.map((prize) => (
                  <tr key={prize.id}>
                    <td>
                      <strong style={{ color: '#f1f5f9' }}>{prize.contest?.name ?? '—'}</strong>
                    </td>
                    <td>{prize.user?.name ?? '—'}</td>
                    <td>
                      <strong style={{ color: '#f1f5f9' }}>{prize.prize_title}</strong>
                      {prize.prize_description ? (
                        <div style={{ color: '#94a3b8', fontSize: '0.82rem', marginTop: '0.25rem' }}>
                          {prize.prize_description}
                        </div>
                      ) : (
                        <div style={{ color: '#64748b', fontSize: '0.82rem', marginTop: '0.25rem' }}>
                          No prize description
                        </div>
                      )}
                    </td>
                    <td>
                      {prize.winning_correct_answers_count ?? '—'} correct ·{' '}
                      {formatDuration(prize.winning_duration_seconds)} · {prize.winning_score} pts
                    </td>
                    <td>{formatDate(prize.awarded_at)}</td>
                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn--ghost admin-btn--sm"
                          onClick={() => startEdit(prize)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--danger admin-btn--sm"
                          onClick={() => handleRevoke(prize.id)}
                        >
                          Revoke
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
