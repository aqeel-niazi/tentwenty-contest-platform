import { type FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  closeContest,
  createQuestion,
  deleteQuestion,
  fetchAdminContest,
  fetchAdminQuestions,
  recalculatePrize,
} from '../../api/admin';
import { getErrorMessage } from '../../api/client';
import LoadingState from '../../components/ui/LoadingState';
import type { AdminContest, AdminQuestion } from '../../types/admin';

const emptyQuestion = {
  type: 'single_select' as const,
  text: '',
  points: 1,
  options: [
    { text: '', is_correct: true },
    { text: '', is_correct: false },
  ],
};

export default function ContestQuestionsPage() {
  const { id } = useParams();
  const contestId = Number(id);
  const [contest, setContest] = useState<AdminContest | null>(null);
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [form, setForm] = useState(emptyQuestion);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    setLoading(true);
    try {
      const [contestData, questionsData] = await Promise.all([
        fetchAdminContest(contestId),
        fetchAdminQuestions(contestId),
      ]);
      setContest(contestData);
      setQuestions(questionsData);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [contestId]);

  function updateOption(index: number, field: 'text' | 'is_correct', value: string | boolean) {
    setForm((prev) => {
      const options = [...prev.options];
      options[index] = { ...options[index], [field]: value };
      return { ...prev, options };
    });
  }

  function addOption() {
    setForm((prev) => ({
      ...prev,
      options: [...prev.options, { text: '', is_correct: false }],
    }));
  }

  async function handleAddQuestion(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const created = await createQuestion(contestId, form);
      setQuestions((prev) => [...prev, created]);
      setForm(emptyQuestion);
      setMessage('Question added.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteQuestion(questionId: number) {
    if (!confirm('Delete this question?')) return;
    try {
      await deleteQuestion(contestId, questionId);
      setQuestions((prev) => prev.filter((q) => q.id !== questionId));
    } catch (err) {
      alert(getErrorMessage(err));
    }
  }

  async function handleRecalculatePrize() {
    try {
      const result = await recalculatePrize(contestId);
      setMessage(result.message);
      await load();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  }

  async function handleCloseContest() {
    if (!contest) return;

    if (
      !confirm(
        `Close "${contest.name}" now?\n\nPlayers can no longer submit answers and the prize will go to the current top-ranked participant.`,
      )
    ) {
      return;
    }

    try {
      const result = await closeContest(contestId);
      setContest(result.data);
      setMessage(result.message);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  }

  if (loading) return <LoadingState label="Loading questions" />;

  return (
    <div>
      <header className="admin-page-header">
        <div>
          <h1>Questions — {contest?.name}</h1>
          <p>Add single-select, multi-select, and true/false questions.</p>
        </div>
        <div className="admin-actions">
          <Link to={`/admin/contests/${contestId}`} className="admin-btn admin-btn--ghost">
            Edit contest
          </Link>
          {contest && !contest.has_ended && (
            <button
              type="button"
              className="admin-btn admin-btn--warning"
              onClick={handleCloseContest}
            >
              Close contest now
            </button>
          )}
          <button
            type="button"
            className="admin-btn admin-btn--primary"
            onClick={handleRecalculatePrize}
          >
            Recalculate prize winner
          </button>
        </div>
      </header>

      {error && <p style={{ color: '#f87171' }}>{error}</p>}
      {message && <p style={{ color: '#34d399', marginBottom: '1rem' }}>{message}</p>}

      <div className="admin-panel" style={{ marginBottom: '1.5rem' }}>
        <div className="admin-panel__head">
          <h2>Existing questions ({questions.length})</h2>
        </div>
        <div style={{ padding: '1rem 1.25rem' }}>
          {questions.length === 0 ? (
            <p style={{ color: '#64748b' }}>No questions yet. Add one below.</p>
          ) : (
            questions.map((q, i) => (
              <div key={q.id} className="admin-question-block">
                <h4>
                  {i + 1}. {q.text}
                </h4>
                <p style={{ color: '#64748b', fontSize: '0.82rem', margin: '0 0 0.5rem' }}>
                  {q.type.replace(/_/g, ' ')} · {q.points} pts · {q.options.length} options
                </p>
                <ul style={{ margin: '0 0 0.75rem', paddingLeft: '1.2rem', color: '#94a3b8' }}>
                  {q.options.map((o) => (
                    <li key={o.id}>
                      {o.text} {o.is_correct && '✓'}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="admin-btn admin-btn--danger admin-btn--sm"
                  onClick={() => handleDeleteQuestion(q.id)}
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="admin-panel">
        <div className="admin-panel__head">
          <h2>Add question</h2>
        </div>
        <form onSubmit={handleAddQuestion} className="admin-form" style={{ padding: '1.25rem' }}>
          <div className="admin-form__row">
            <div className="field">
              <label>Type</label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    type: e.target.value as typeof form.type,
                  }))
                }
              >
                <option value="single_select">Single select</option>
                <option value="multi_select">Multi select</option>
                <option value="true_false">True / False</option>
              </select>
            </div>
            <div className="field">
              <label>Points</label>
              <input
                type="number"
                min={1}
                value={form.points}
                onChange={(e) => setForm((prev) => ({ ...prev, points: Number(e.target.value) }))}
              />
            </div>
          </div>

          <div className="field">
            <label>Question text</label>
            <textarea
              value={form.text}
              onChange={(e) => setForm((prev) => ({ ...prev, text: e.target.value }))}
              required
            />
          </div>

          <div>
            <label style={{ color: '#94a3b8', fontSize: '0.82rem', fontWeight: 600 }}>
              Answer options
            </label>
            {form.options.map((opt, index) => (
              <div key={index} className="admin-option-row">
                <input
                  value={opt.text}
                  onChange={(e) => updateOption(index, 'text', e.target.value)}
                  placeholder={`Option ${index + 1}`}
                  required
                />
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#cbd5e1' }}>
                  <input
                    type="checkbox"
                    checked={opt.is_correct}
                    onChange={(e) => updateOption(index, 'is_correct', e.target.checked)}
                  />
                  Correct
                </label>
              </div>
            ))}
            <button type="button" className="admin-btn admin-btn--ghost admin-btn--sm" onClick={addOption}>
              + Add option
            </button>
          </div>

          <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
            {saving ? 'Adding…' : 'Add question'}
          </button>
        </form>
      </div>
    </div>
  );
}
