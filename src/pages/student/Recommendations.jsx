// src/pages/student/Recommendations.jsx
// ---------------------------------------------------------------------------
// Career recommendations page (route "/student/recommendations").
//
// All numbers come from services/recommendationEngine.js, which scores the
// careers using the student's saved marks, interests, skills and latest
// assessment result. Nothing on this page is random or hard-coded.
//
// For every career the page shows: title, suitability %, description,
// "why it matches", required skills, suggested courses, areas to improve and
// an optional score breakdown.
//
// "Track preparation" saves the career as the student's goal for the
// Progress Tracker page (storage.js -> saveProgress).
// ---------------------------------------------------------------------------

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Target,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  Lightbulb,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getProgress, saveProgress } from '../../services/storage';
import {
  getRecommendationsForStudent,
  getSuitabilityInfo,
  COMPONENT_WEIGHTS,
  COMPONENT_LABELS,
} from '../../services/recommendationEngine';
import {
  PageHeader,
  Card,
  Button,
  Badge,
  TagList,
  ProgressBar,
  EmptyState,
  Alert,
  ConfirmDialog,
} from '../../components/ui';

const INITIAL_VISIBLE = 5;

// Badge colour for the confidence level.
const CONFIDENCE_VARIANT = { High: 'success', Medium: 'warning', Low: 'neutral' };

// Bar colour for a 0-100 score.
const toneFor = (score) => (score >= 70 ? 'success' : score >= 45 ? '' : 'warning');

export default function Recommendations() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // Computed once when the page opens (reads localStorage through the services).
  const data = useMemo(() => getRecommendationsForStudent(user.id), [user.id]);
  const { recommendations, readiness, confidence, canRecommend, missing, result } = data;

  const [trackedCareerId, setTrackedCareerId] = useState(() => {
    const record = getProgress(user.id);
    return record ? record.careerId : null;
  });
  const [showAll, setShowAll] = useState(false);
  const [expanded, setExpanded] = useState({}); // careerId -> true when the breakdown is open
  const [pendingCareer, setPendingCareer] = useState(null); // career waiting for confirmation

  // ---------- Tracking a career ----------

  const startTracking = (career) => {
    saveProgress({ studentId: user.id, careerId: career.careerId, completedMilestones: [] });
    setTrackedCareerId(career.careerId);
    setPendingCareer(null);
    toast.success(`${career.title} is now your career goal.`);
    navigate('/student/progress');
  };

  const handleTrack = (career) => {
    if (trackedCareerId === career.careerId) {
      navigate('/student/progress');
      return;
    }
    // Switching goals would reset ticked milestones, so ask first.
    const existing = getProgress(user.id);
    if (existing && existing.completedMilestones.length > 0) {
      setPendingCareer(career);
      return;
    }
    startTracking(career);
  };

  const toggleBreakdown = (careerId) =>
    setExpanded((current) => ({ ...current, [careerId]: !current[careerId] }));

  // ---------- Nothing to recommend from yet ----------

  if (!canRecommend) {
    return (
      <div>
        <PageHeader title="Career Recommendations" subtitle="Careers ranked by how well they fit you." />
        <Card>
          <EmptyState
            icon={Sparkles}
            title="We need a little more information"
            message="Add your marks, interests and skills and take the assessment, and PathWise will rank 12 careers for you."
            action={
              <div className="flex gap-1 flex-wrap justify-center mt-1">
                <Button to="/student/profile">Complete your profile</Button>
                <Button to="/student/assessment" variant="secondary">
                  Take the assessment
                </Button>
              </div>
            }
          />
        </Card>
      </div>
    );
  }

  const visible = showAll ? recommendations : recommendations.slice(0, INITIAL_VISIBLE);
  const chartData = recommendations.map((item) => ({ name: item.title, value: item.suitability }));

  const inputs = [
    { label: 'Academic marks', used: readiness.marks },
    { label: 'Interests', used: readiness.interests },
    { label: 'Skills', used: readiness.skills },
    { label: 'Aptitude & personality', used: readiness.assessment },
  ];

  return (
    <div>
      <PageHeader
        title="Career Recommendations"
        subtitle="Calculated from your marks, interests, skills and assessment results. The same data always gives the same percentages."
      />

      {/* ---------- Data used and confidence ---------- */}
      <Card className="mb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <div className="flex items-center gap-1 flex-wrap mb-1">
              <h3 className="mb-0">Data used for these results</h3>
              <Badge variant={CONFIDENCE_VARIANT[confidence]}>{confidence} confidence</Badge>
            </div>
            <div className="tag-list">
              {inputs.map((input) => (
                <span key={input.label} className={`tag ${input.used ? 'tag-match' : 'tag-missing'}`}>
                  {input.used ? 'Used' : 'Missing'}: {input.label}
                </span>
              ))}
            </div>
          </div>
          {result && (
            <span className="text-small text-muted">Based on your latest assessment attempt</span>
          )}
        </div>
        {missing.length > 0 && (
          <Alert variant="info" className="mt-2">
            Your results will be more accurate once you add {missing.join(', ')}. Missing data is left out of the
            calculation instead of being guessed.
          </Alert>
        )}
      </Card>

      {/* ---------- Overview chart ---------- */}
      <Card title="Match overview" subtitle="Suitability of all careers at a glance" className="mb-3">
        <div className="chart-box-lg" style={{ height: 420 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e3e7f1" />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
              <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 12 }} />
              <Tooltip formatter={(value) => [`${value}%`, 'Suitability']} />
              <Bar dataKey="value" fill="#4f46e5" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* ---------- Career cards ---------- */}
      {visible.map((item) => {
        const info = getSuitabilityInfo(item.suitability);
        const isTracked = trackedCareerId === item.careerId;
        const isOpen = Boolean(expanded[item.careerId]);

        return (
          <div key={item.careerId} className="card career-card">
            <div className="career-card-head">
              <div className="career-title-row">
                <span className={`rank-badge ${item.rank === 1 ? 'rank-1' : ''}`}>{item.rank}</span>
                <div>
                  <h3 className="mb-0">{item.title}</h3>
                  <div className="flex items-center gap-1 flex-wrap" style={{ marginTop: 4 }}>
                    <Badge variant="neutral">{item.category}</Badge>
                    {isTracked && <Badge variant="primary">Your career goal</Badge>}
                  </div>
                </div>
              </div>
              <div className="suitability">
                <div className="suitability-value">{item.suitability}%</div>
                <div className="suitability-label">
                  <Badge variant={info.variant}>{info.label}</Badge>
                </div>
              </div>
            </div>

            <ProgressBar value={item.suitability} showValue={false} tone={toneFor(item.suitability)} />

            <p className="text-muted mt-1 mb-0">{item.description}</p>

            <div className="career-section-title">Why this career matches you</div>
            <div className="why-box">{item.explanation}</div>

            <div className="career-section-title">Required skills</div>
            <TagList items={item.requiredSkills} />
            {(item.matchedSkills.length > 0 || (readiness.skills && item.missingSkills.length > 0)) && (
              <div className="grid-2 mt-1">
                {item.matchedSkills.length > 0 && (
                  <div>
                    <div className="text-small text-muted mb-1">
                      <Check size={14} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> You already have
                    </div>
                    <TagList items={item.matchedSkills} variant="match" />
                  </div>
                )}
                {readiness.skills && item.missingSkills.length > 0 && (
                  <div>
                    <div className="text-small text-muted mb-1">
                      <X size={14} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> Skills to build
                    </div>
                    <TagList items={item.missingSkills} variant="missing" />
                  </div>
                )}
              </div>
            )}

            <div className="career-section-title">Suggested courses</div>
            {item.courses.length === 0 ? (
              <p className="text-muted text-small mb-0">No courses are listed for this career yet.</p>
            ) : (
              <ul className="course-list">
                {item.courses.map((course) => (
                  <li key={course.id}>
                    <span className="fw-600">{course.name}</span>{' '}
                    <span className="text-muted">
                      ({course.level}, {course.duration})
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {item.improvements.length > 0 && (
              <>
                <div className="career-section-title">Areas to improve</div>
                <ul className="course-list">
                  {item.improvements.map((tip) => (
                    <li key={tip}>
                      <Lightbulb size={14} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 4 }} />
                      {tip}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {isOpen && (
              <>
                <div className="career-section-title">Score breakdown</div>
                {Object.keys(COMPONENT_LABELS).map((key) => {
                  const score = item.breakdown[key];
                  return (
                    <div key={key} className="breakdown-row">
                      <span className="breakdown-label">{COMPONENT_LABELS[key]}</span>
                      <ProgressBar value={score === null ? 0 : score} showValue={false} size="sm" tone={toneFor(score || 0)} />
                      <span className="breakdown-value">{score === null ? 'No data' : `${score}%`}</span>
                    </div>
                  );
                })}
              </>
            )}

            <div className="flex gap-1 flex-wrap mt-2">
              <Button
                variant={isTracked ? 'secondary' : 'primary'}
                size="sm"
                icon={Target}
                onClick={() => handleTrack(item)}
              >
                {isTracked ? 'Open progress tracker' : 'Track preparation'}
              </Button>
              <Button to="/student/appointments" variant="secondary" size="sm" icon={CalendarCheck}>
                Discuss with a counsellor
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={isOpen ? ChevronUp : ChevronDown}
                onClick={() => toggleBreakdown(item.careerId)}
              >
                {isOpen ? 'Hide score breakdown' : 'Show score breakdown'}
              </Button>
            </div>
          </div>
        );
      })}

      {recommendations.length > INITIAL_VISIBLE && (
        <div className="text-center mb-3">
          <Button
            variant="secondary"
            icon={showAll ? ChevronUp : ChevronDown}
            onClick={() => setShowAll((current) => !current)}
          >
            {showAll ? `Show top ${INITIAL_VISIBLE} only` : `Show all ${recommendations.length} careers`}
          </Button>
        </div>
      )}

      {/* ---------- How scores are calculated ---------- */}
      <Card
        title="How these percentages are calculated"
        subtitle="Each career gets five component scores, combined with these weights."
      >
        <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
          {Object.keys(COMPONENT_WEIGHTS).map((key) => (
            <div key={key} className="note-card" style={{ marginBottom: 0 }}>
              <div className="fw-600">{COMPONENT_LABELS[key]}</div>
              <div className="stat-value" style={{ fontSize: '1.3rem' }}>
                {Math.round(COMPONENT_WEIGHTS[key] * 100)}%
              </div>
            </div>
          ))}
        </div>
        <p className="text-small text-muted mt-2 mb-0">
          Marks, aptitude and personality scores are weighted by how much each career depends on them. Interests and
          skills are the share of the career&apos;s interests and required skills that you have. If you have not
          provided a component yet, it is left out and the remaining weights are scaled up to 100%.
        </p>
      </Card>

      <ConfirmDialog
        isOpen={Boolean(pendingCareer)}
        title="Change your career goal?"
        message={
          pendingCareer
            ? `Switching to ${pendingCareer.title} will reset the milestones you have ticked for your current goal.`
            : ''
        }
        confirmLabel="Switch goal"
        confirmVariant="primary"
        cancelLabel="Keep current goal"
        onConfirm={() => startTracking(pendingCareer)}
        onCancel={() => setPendingCareer(null)}
      />
    </div>
  );
}