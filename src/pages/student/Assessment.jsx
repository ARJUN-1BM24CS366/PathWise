// src/pages/student/Assessment.jsx
// ---------------------------------------------------------------------------
// Aptitude & personality assessment (route "/student/assessment").
//
// Views (one component, switched with the `view` state):
//   intro       - explains the assessment (shown when no result exists yet)
//   aptitude    - Part 1: 16 multiple-choice questions grouped by area
//   personality - Part 2: 15 statements answered on a 1-5 agreement scale
//   results     - scores, charts, strengths and attempt history
//
// Scoring and saving are done by submitAssessment() in
// services/recommendationEngine.js. Every attempt is kept; the latest attempt
// is the one used for career recommendations.
// ---------------------------------------------------------------------------

import { useState } from 'react';
import {
  ClipboardCheck,
  Brain,
  Sparkles,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  Send,
  Clock,
  Eye,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getResultsForStudent, addNotification } from '../../services/storage';
import {
  submitAssessment,
  getScoreLevel,
  getTopEntries,
} from '../../services/recommendationEngine';
import { formatDateTime } from '../../services/appointments';
import {
  APTITUDE_DIMENSIONS,
  PERSONALITY_TRAITS,
  getAptitudeLabel,
  getTraitLabel,
} from '../../data/careers';
import {
  APTITUDE_QUESTIONS,
  PERSONALITY_QUESTIONS,
  LIKERT_OPTIONS,
  ASSESSMENT_COUNTS,
  getAptitudeQuestionsByDimension,
} from '../../data/questions';
import {
  PageHeader,
  Card,
  Button,
  Badge,
  ProgressBar,
  ScoreCircle,
  EmptyState,
  Alert,
  ConfirmDialog,
} from '../../components/ui';

// ---------- Question lists with running numbers (built once) ----------

let aptitudeCounter = 0;
const APTITUDE_GROUPS = getAptitudeQuestionsByDimension().map((group) => ({
  ...group,
  questions: group.questions.map((question) => {
    aptitudeCounter += 1;
    return { ...question, number: aptitudeCounter };
  }),
}));

// Personality statements are shown as one numbered list with no trait headings.
const PERSONALITY_LIST = PERSONALITY_QUESTIONS.map((question, index) => ({
  ...question,
  number: index + 1,
}));

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

// Progress bar colour for a 0-100 score.
const toneFor = (score) => (score >= 75 ? 'success' : score >= 50 ? '' : 'warning');

// Average of the values of an object such as { logical: 75, numerical: 50 }.
const averageOf = (scores) => {
  const values = Object.values(scores || {});
  return values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;
};

// Scrolls the page back to the top (used when the view changes).
const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

export default function Assessment() {
  const { user } = useAuth();
  const toast = useToast();

  const [results, setResults] = useState(() => getResultsForStudent(user.id));
  const [view, setView] = useState(() => (results.length > 0 ? 'results' : 'intro'));
  const [selectedId, setSelectedId] = useState(null);

  const [aptitudeAnswers, setAptitudeAnswers] = useState({});
  const [personalityAnswers, setPersonalityAnswers] = useState({});
  const [showMissing, setShowMissing] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const hasAnswers = Object.keys(aptitudeAnswers).length + Object.keys(personalityAnswers).length > 0;
  const backView = results.length > 0 ? 'results' : 'intro';

  // ---------- Starting, cancelling, moving between parts ----------

  const handleStart = () => {
    setAptitudeAnswers({});
    setPersonalityAnswers({});
    setShowMissing(false);
    setView('aptitude');
    scrollToTop();
  };

  const handleCancel = () => {
    if (hasAnswers) {
      setConfirmCancel(true);
      return;
    }
    setView(backView);
  };

  const confirmCancelAssessment = () => {
    setConfirmCancel(false);
    setAptitudeAnswers({});
    setPersonalityAnswers({});
    setShowMissing(false);
    setView(backView);
    scrollToTop();
  };

  // Highlights unanswered questions and scrolls to the first one.
  const reportMissing = (missing) => {
    setShowMissing(true);
    toast.error(`Please answer ${missing.length} more question${missing.length === 1 ? '' : 's'} to continue.`);
    const element = document.getElementById(`question-${missing[0].id}`);
    if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleContinue = () => {
    const missing = APTITUDE_QUESTIONS.filter((question) => aptitudeAnswers[question.id] === undefined);
    if (missing.length > 0) {
      reportMissing(missing);
      return;
    }
    setShowMissing(false);
    setView('personality');
    scrollToTop();
  };

  const handleSubmit = () => {
    const missing = PERSONALITY_QUESTIONS.filter((question) => personalityAnswers[question.id] === undefined);
    if (missing.length > 0) {
      reportMissing(missing);
      return;
    }

    const saved = submitAssessment(user.id, aptitudeAnswers, personalityAnswers);
    addNotification(
      user.id,
      'Your assessment results are ready. Check your updated career recommendations.',
      'success'
    );
    setResults(getResultsForStudent(user.id));
    setSelectedId(saved.id);
    setAptitudeAnswers({});
    setPersonalityAnswers({});
    setShowMissing(false);
    setView('results');
    scrollToTop();
    toast.success('Assessment submitted. Your results are ready!');
  };

  // ---------- View: intro ----------

  if (view === 'intro') {
    return (
      <div>
        <PageHeader
          title="Aptitude & Personality Assessment"
          subtitle="Discover your strengths. The results make your career recommendations much more accurate."
        />
        <Card>
          <div className="grid-2">
            <div>
              <div className="flex items-center gap-1 mb-1">
                <Brain size={22} className="text-primary" aria-hidden="true" />
                <h3 className="mb-0">Part 1: Aptitude</h3>
              </div>
              <p className="text-muted">
                {ASSESSMENT_COUNTS.aptitude} multiple-choice questions across {APTITUDE_DIMENSIONS.length} areas:{' '}
                {APTITUDE_DIMENSIONS.map((dimension) => dimension.label).join(', ')}.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1 mb-1">
                <ClipboardCheck size={22} className="text-primary" aria-hidden="true" />
                <h3 className="mb-0">Part 2: Personality</h3>
              </div>
              <p className="text-muted">
                {ASSESSMENT_COUNTS.personality} statements. Say how much you agree with each one, from Strongly
                Disagree to Strongly Agree.
              </p>
            </div>
          </div>
          <Alert variant="info" className="mt-1">
            There are no passing marks. Answer honestly and do not overthink the personality statements. It takes
            about 10 minutes and you can retake it later.
          </Alert>
          <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
            <Button size="lg" icon={ArrowRight} onClick={handleStart}>
              Start assessment
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // ---------- View: Part 1 (aptitude) ----------

  if (view === 'aptitude') {
    const answered = Object.keys(aptitudeAnswers).length;
    return (
      <div>
        <PageHeader title="Part 1 of 2: Aptitude" subtitle="Choose one answer for every question." />

        <div className="assessment-progress">
          <ProgressBar
            label={`${answered} of ${ASSESSMENT_COUNTS.aptitude} answered`}
            value={(answered / ASSESSMENT_COUNTS.aptitude) * 100}
            tone={answered === ASSESSMENT_COUNTS.aptitude ? 'success' : ''}
          />
        </div>

        {APTITUDE_GROUPS.map((group) => (
          <div key={group.id}>
            <h3 className="mt-2 mb-1">{group.label}</h3>
            <p className="text-muted text-small">{group.description}</p>
            {group.questions.map((question) => {
              const isMissing = showMissing && aptitudeAnswers[question.id] === undefined;
              return (
                <div
                  key={question.id}
                  id={`question-${question.id}`}
                  className="card question-card"
                  style={isMissing ? { borderColor: 'var(--danger)' } : undefined}
                >
                  <div className="question-meta">
                    <span className="question-number">Question {question.number}</span>
                    {isMissing && <Badge variant="danger">Unanswered</Badge>}
                  </div>
                  <p className="question-text">{question.question}</p>
                  <div className="option-list">
                    {question.options.map((option, index) => {
                      const selected = aptitudeAnswers[question.id] === index;
                      return (
                        <button
                          key={option}
                          type="button"
                          className={`option ${selected ? 'selected' : ''}`}
                          aria-pressed={selected}
                          onClick={() =>
                            setAptitudeAnswers((current) => ({ ...current, [question.id]: index }))
                          }
                        >
                          <span className="option-marker">{OPTION_LETTERS[index]}</span>
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        <div className="form-actions">
          <Button variant="secondary" onClick={handleCancel}>
            Cancel
          </Button>
          <Button icon={ArrowRight} onClick={handleContinue}>
            Continue to Part 2
          </Button>
        </div>

        <ConfirmDialog
          isOpen={confirmCancel}
          title="Discard your answers?"
          message="Your answers have not been saved yet. If you cancel now, you will need to start again."
          confirmLabel="Discard answers"
          cancelLabel="Keep going"
          onConfirm={confirmCancelAssessment}
          onCancel={() => setConfirmCancel(false)}
        />
      </div>
    );
  }

  // ---------- View: Part 2 (personality) ----------

  if (view === 'personality') {
    const answered = Object.keys(personalityAnswers).length;
    return (
      <div>
        <PageHeader
          title="Part 2 of 2: Personality"
          subtitle="How much do you agree with each statement? Go with your first instinct."
        />

        <div className="assessment-progress">
          <ProgressBar
            label={`${answered} of ${ASSESSMENT_COUNTS.personality} answered`}
            value={(answered / ASSESSMENT_COUNTS.personality) * 100}
            tone={answered === ASSESSMENT_COUNTS.personality ? 'success' : ''}
          />
        </div>

        {PERSONALITY_LIST.map((question) => {
          const isMissing = showMissing && personalityAnswers[question.id] === undefined;
          return (
            <div
              key={question.id}
              id={`question-${question.id}`}
              className="card question-card"
              style={isMissing ? { borderColor: 'var(--danger)' } : undefined}
            >
              <div className="question-meta">
                <span className="question-number">Statement {question.number}</span>
                {isMissing && <Badge variant="danger">Unanswered</Badge>}
              </div>
              <p className="question-text">{question.statement}</p>
              <div className="likert-scale">
                {LIKERT_OPTIONS.map((option) => {
                  const selected = personalityAnswers[question.id] === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={`likert-option ${selected ? 'selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() =>
                        setPersonalityAnswers((current) => ({ ...current, [question.id]: option.value }))
                      }
                    >
                      <span className="likert-value">{option.value}</span>
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="form-actions">
          <Button
            variant="secondary"
            icon={ArrowLeft}
            onClick={() => {
              setShowMissing(false);
              setView('aptitude');
              scrollToTop();
            }}
          >
            Back to Part 1
          </Button>
          <Button variant="ghost" onClick={handleCancel}>
            Cancel
          </Button>
          <Button variant="success" icon={Send} onClick={handleSubmit}>
            Submit assessment
          </Button>
        </div>

        <ConfirmDialog
          isOpen={confirmCancel}
          title="Discard your answers?"
          message="Your answers have not been saved yet. If you cancel now, you will need to start again."
          confirmLabel="Discard answers"
          cancelLabel="Keep going"
          onConfirm={confirmCancelAssessment}
          onCancel={() => setConfirmCancel(false)}
        />
      </div>
    );
  }

  // ---------- View: results ----------

  const selected = results.find((item) => item.id === selectedId) || results[0];

  if (!selected) {
    return (
      <div>
        <PageHeader title="Assessment Results" />
        <Card>
          <EmptyState
            icon={ClipboardCheck}
            title="No assessment results yet"
            message="Take the assessment to see your aptitude and personality scores."
            action={
              <Button className="mt-1" onClick={handleStart}>
                Start assessment
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const isLatest = selected.id === results[0].id;
  const aptitudeAverage = averageOf(selected.aptitudeScores);
  const topAptitude = getTopEntries(selected.aptitudeScores, 2);
  const topTraits = getTopEntries(selected.personalityScores, 2);

  const aptitudeChart = APTITUDE_DIMENSIONS.map((dimension) => ({
    name: dimension.label.split(' ')[0],
    fullName: dimension.label,
    score: selected.aptitudeScores[dimension.id] || 0,
  }));
  const personalityChart = PERSONALITY_TRAITS.map((trait) => ({
    trait: trait.label,
    score: selected.personalityScores[trait.id] || 0,
  }));

  return (
    <div>
      <PageHeader
        title="Assessment Results"
        subtitle={`Completed ${formatDateTime(selected.completedAt)}`}
        actions={
          <>
            <Button variant="secondary" icon={RotateCcw} onClick={handleStart}>
              Retake assessment
            </Button>
            <Button to="/student/recommendations" icon={Sparkles}>
              View recommendations
            </Button>
          </>
        }
      />

      {!isLatest && (
        <Alert variant="info" className="mb-2">
          You are viewing an earlier attempt. Your career recommendations use your latest attempt from{' '}
          {formatDateTime(results[0].completedAt)}.
        </Alert>
      )}

      {/* Summary */}
      <div className="grid-3 mb-3">
        <Card title="Overall aptitude">
          <ScoreCircle value={aptitudeAverage} label="average" />
          <p className="text-muted text-small text-center mt-1 mb-0">Average across the four aptitude areas</p>
        </Card>
        <Card title="Strongest aptitude areas">
          {topAptitude.map((entry, index) => (
            <div key={entry.id} className="list-row">
              <span className="fw-600">
                {index + 1}. {getAptitudeLabel(entry.id)}
              </span>
              <Badge variant={getScoreLevel(entry.score).variant}>{entry.score}%</Badge>
            </div>
          ))}
        </Card>
        <Card title="Strongest personality traits">
          {topTraits.map((entry, index) => (
            <div key={entry.id} className="list-row">
              <span className="fw-600">
                {index + 1}. {getTraitLabel(entry.id)}
              </span>
              <Badge variant={getScoreLevel(entry.score).variant}>{entry.score}%</Badge>
            </div>
          ))}
        </Card>
      </div>

      {/* Detailed scores */}
      <div className="grid-2 mb-3">
        <Card title="Aptitude scores" subtitle="Percentage of questions answered correctly in each area">
          {APTITUDE_DIMENSIONS.map((dimension) => {
            const score = selected.aptitudeScores[dimension.id] || 0;
            const level = getScoreLevel(score);
            return (
              <div key={dimension.id} className="mb-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="fw-600">{dimension.label}</span>
                  <Badge variant={level.variant}>{level.label}</Badge>
                </div>
                <ProgressBar value={score} tone={toneFor(score)} />
                <div className="text-small text-muted">{dimension.description}</div>
              </div>
            );
          })}
        </Card>

        <Card title="Personality scores" subtitle="How strongly each trait shows in your answers">
          {PERSONALITY_TRAITS.map((trait) => {
            const score = selected.personalityScores[trait.id] || 0;
            const level = getScoreLevel(score);
            return (
              <div key={trait.id} className="mb-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="fw-600">{trait.label}</span>
                  <Badge variant={level.variant}>{level.label}</Badge>
                </div>
                <ProgressBar value={score} tone={toneFor(score)} />
                <div className="text-small text-muted">{trait.description}</div>
              </div>
            );
          })}
        </Card>
      </div>

      {/* Charts */}
      <div className="grid-2 mb-3">
        <Card title="Aptitude chart">
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={aptitudeChart} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e3e7f1" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Score']}
                  labelFormatter={(label, payload) => (payload && payload[0] ? payload[0].payload.fullName : label)}
                />
                <Bar dataKey="score" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Personality chart">
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={personalityChart} outerRadius="70%">
                <PolarGrid stroke="#e3e7f1" />
                <PolarAngleAxis dataKey="trait" tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => [`${value}%`, 'Score']} />
                <Radar dataKey="score" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.35} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Attempt history */}
      {results.length > 1 && (
        <Card title="Your attempts" subtitle="Your latest attempt is used for career recommendations.">
          {results.map((attempt, index) => (
            <div key={attempt.id} className="list-row">
              <div>
                <div className="fw-600 flex items-center gap-1 flex-wrap">
                  <Clock size={15} aria-hidden="true" />
                  {formatDateTime(attempt.completedAt)}
                  {index === 0 && <Badge variant="success">Latest</Badge>}
                </div>
                <div className="text-small text-muted">
                  Overall aptitude {averageOf(attempt.aptitudeScores)}%
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={Eye}
                disabled={attempt.id === selected.id}
                onClick={() => setSelectedId(attempt.id)}
              >
                {attempt.id === selected.id ? 'Viewing' : 'View'}
              </Button>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}