import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createContest, fetchAdminContest, updateContest } from '../../api/admin';
import { getErrorMessage } from '../../api/client';
import LoadingState from '../../components/ui/LoadingState';
import { datetimeLocalToIso, isoToDatetimeLocal } from '../../utils/format';

const defaultForm = {
  name: '',
  description: '',
  access_level: 'normal' as 'normal' | 'vip',
  starts_at: '',
  ends_at: '',
  prize_title: '',
  prize_description: '',
  is_active: true,
  is_featured: false,
  display_weight: 1,
};

export default function ContestFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    fetchAdminContest(Number(id))
      .then((contest) => {
        setForm({
          name: contest.name,
          description: contest.description ?? '',
          access_level: contest.access_level,
          starts_at: isoToDatetimeLocal(contest.starts_at),
          ends_at: isoToDatetimeLocal(contest.ends_at),
          prize_title: contest.prize_title,
          prize_description: contest.prize_description ?? '',
          is_active: contest.is_active,
          is_featured: contest.is_featured,
          display_weight: contest.display_weight,
        });
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  function updateField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        starts_at: datetimeLocalToIso(form.starts_at),
        ends_at: datetimeLocalToIso(form.ends_at),
      };
      if (isEdit) {
        await updateContest(Number(id), payload);
        navigate(`/admin/contests/${id}/questions`);
      } else {
        const created = await createContest(payload);
        navigate(`/admin/contests/${created.id}/questions`);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Loading contest" />;

  return (
    <div>
      <header className="admin-page-header">
        <div>
          <h1>{isEdit ? 'Edit contest' : 'New contest'}</h1>
          <p>Set schedule, prize, and how the contest appears on the public site.</p>
        </div>
      </header>

      {error && <p style={{ color: '#f87171', marginBottom: '1rem' }}>{error}</p>}

      <form onSubmit={handleSubmit} className="admin-form">
        <div className="field">
          <label>Contest name</label>
          <input
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label>Description</label>
          <textarea
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
          />
        </div>

        <div className="admin-form__row">
          <div className="field">
            <label>Access level</label>
            <select
              value={form.access_level}
              onChange={(e) => updateField('access_level', e.target.value as 'normal' | 'vip')}
            >
              <option value="normal">Normal</option>
              <option value="vip">VIP</option>
            </select>
          </div>
          <div className="field">
            <label>Display weight (random order)</label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.display_weight}
              onChange={(e) => updateField('display_weight', Number(e.target.value))}
            />
          </div>
        </div>

        <div className="admin-form__row">
          <div className="field">
            <label>Starts at</label>
            <input
              type="datetime-local"
              value={form.starts_at}
              onChange={(e) => updateField('starts_at', e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>Ends at</label>
            <input
              type="datetime-local"
              value={form.ends_at}
              onChange={(e) => updateField('ends_at', e.target.value)}
              required
            />
          </div>
        </div>

        <div className="field">
          <label>Prize title</label>
          <input
            value={form.prize_title}
            onChange={(e) => updateField('prize_title', e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label>Prize description</label>
          <textarea
            value={form.prize_description}
            onChange={(e) => updateField('prize_description', e.target.value)}
          />
        </div>

        <div className="admin-form__checks">
          <label>
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => updateField('is_active', e.target.checked)}
            />
            Active (visible on site)
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => updateField('is_featured', e.target.checked)}
            />
            Featured (pinned in listings)
          </label>
        </div>

        <div className="admin-actions">
          <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save & manage questions' : 'Create & add questions'}
          </button>
          <Link to="/admin/contests" className="admin-btn admin-btn--ghost">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
