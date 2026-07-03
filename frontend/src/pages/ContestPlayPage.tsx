import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { fetchContestQuestions, submitContest } from '../api/contests';
import { getErrorMessage } from '../api/client';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import LoadingState from '../components/ui/LoadingState';
import { useElapsedSeconds } from '../hooks/useElapsedSeconds';
import { formatDuration, formatElapsedTimer, questionTypeLabel } from '../utils/format';
import type { Question } from '../types';

export default function ContestPlayPage() {
  const { id } = useParams();
  const contestId = Number(id);
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, number[]>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const elapsedSeconds = useElapsedSeconds(startedAt);

  useEffect(() => {
    fetchContestQuestions(contestId)
      .then((response) => {
        setQuestions(response.data);
        setStartedAt(response.started_at);
        const initial: Record<number, number[]> = {};
        response.data.forEach((question) => {
          initial[question.id] = [];
        });
        setAnswers(initial);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [contestId]);

  const answeredCount = useMemo(
    () => Object.values(answers).filter((ids) => ids.length > 0).length,
    [answers],
  );

  const progress = questions.length ? (answeredCount / questions.length) * 100 : 0;

  function toggleOption(question: Question, optionId: number) {
    setAnswers((prev) => {
      const current = prev[question.id] || [];
      if (question.type === 'multi_select') {
        const exists = current.includes(optionId);
        return {
          ...prev,
          [question.id]: exists
            ? current.filter((oid) => oid !== optionId)
            : [...current, optionId],
        };
      }
      return { ...prev, [question.id]: [optionId] };
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = Object.entries(answers).map(([questionId, optionIds]) => ({
        question_id: Number(questionId),
        option_ids: optionIds,
      }));
      const result = await submitContest(contestId, payload);
      navigate(`/contests/${contestId}`, {
        state: {
          message: `Submitted! ${result.data.correct_answers_count ?? 0} correct, ${result.data.score} points in ${formatDuration(result.data.duration_seconds)}.`,
        },
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState label="Loading questions" />;

  return (
    <div>
      <Link to={`/contests/${contestId}`} className="back-link">
        ← Back to contest
      </Link>

      <div className="play-header">
        <div className="play-header__top">
          <h1 className="page-header__title">Your answers</h1>
          <div className="play-timer" aria-live="polite" aria-label="Elapsed contest time">
            <span className="play-timer__label">Time</span>
            <span className="play-timer__value">{formatElapsedTimer(elapsedSeconds)}</span>
          </div>
        </div>

        <Alert variant="info" className="play-ranking-note">
          Winners are ranked by <strong>most correct answers</strong>, then{' '}
          <strong>fastest completion time</strong>. This timer counts from when you joined.
        </Alert>

        <div className="play-progress">
          <span>
            {answeredCount} of {questions.length} answered
          </span>
          <div className="play-progress__bar">
            <div className="play-progress__fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <form onSubmit={handleSubmit}>
        {questions.map((question, index) => (
          <div key={question.id} className="card question-card">
            <p className="question-card__num">
              Question {String(index + 1).padStart(2, '0')}
            </p>
            <h3 className="card__title">{question.text}</h3>
            <div className="question-card__meta">
              <Badge variant="normal">{questionTypeLabel(question.type)}</Badge>
              <Badge variant="open">{question.points} pts</Badge>
            </div>
            <div className="options">
              {question.options.map((option) => {
                const selected = answers[question.id]?.includes(option.id);
                const isMulti = question.type === 'multi_select';
                return (
                  <label
                    key={option.id}
                    className={`option ${isMulti ? 'option--checkbox' : 'option--radio'} ${selected ? 'selected' : ''}`}
                  >
                    <input
                      type={isMulti ? 'checkbox' : 'radio'}
                      name={`question-${question.id}`}
                      checked={selected}
                      onChange={() => toggleOption(question, option.id)}
                    />
                    <span className="option__indicator" />
                    {option.text}
                  </label>
                );
              })}
            </div>
          </div>
        ))}

        <div className="submit-bar">
          <div className="submit-bar__timer">
            <span className="submit-bar__timer-label">Elapsed</span>
            <span className="submit-bar__timer-value">{formatElapsedTimer(elapsedSeconds)}</span>
          </div>
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit all answers'}
          </button>
        </div>
      </form>
    </div>
  );
}
