// src/pages/student/StudentDashboard.jsx
// ---------------------------------------------------------------------------
// Student home page (route "/student").
//
// Everything shown here is read from localStorage through the services:
//   - profile completeness checklist     (recommendationEngine.js)
//   - latest assessment result and charts (storage.js)
//   - top career matches                  (recommendationEngine.js)
//   - upcoming appointments               (appointments.js)
//   - career preparation progress         (storage.js + demoData.js)
// ---------------------------------------------------------------------------

import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  UserCircle,
  ClipboardCheck,
  Sparkles,
  CalendarCheck,
  ArrowRight,
  Check,
  TrendingUp,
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
import { getProfile, getLatestResult, getProgress, getCareerById } from '../../services/storage';
import {
  getProfileCompleteness,
  getRecommendationsForStudent,
  getSuitabilityInfo,
} from '../../services/recommendationEngine';
import {
  getAppointmentsForStudent,
  formatDate,
  formatDateTime,
  getTodayString,
  STATUS_VARIANTS,
} from '../../services/appointments';
import { APTITUDE_DIMENSIONS, PERSONALITY_TRAITS } from '../../data/careers';
import { PREPARATION_MILESTONES } from '../../data/demoData';
import { Card, StatCard, ProgressBar, Badge, Button, EmptyState, Alert } from '../../components/ui';

// Where each unfinished checklist item should send the student.
const CHECKLIST_LINKS = {
  personal: '/student/profile',
  marks: '/student/profile',
  interests: '/student/profile',
  skills: '/student/profile',
  assessment: '/student/assessment',
};

// Appointments in these statuses still need attention.
const OPEN_STATUSES = ['Requested', 'Pending', 'Approved', 'Scheduled', 'In Progress'];

export default function StudentDashboard() {
  const { user } = useAuth();

  // Read everything once per visit to this page.
  const data = useMemo(() => {
    const profile = getProfile(user.id);
    const result = getLatestResult(user.id);
    const completeness = getProfileCompleteness(profile, result);
    const recommendationData = getRecommendationsForStudent(user.id);

    const today = getTodayString();
    const upcoming = getAppointmentsForStudent(user.id)
      .filter((item) => OPEN_STATUSES.includes(item.status) && item.date >= today)
      .sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));

    const progressRecord = getProgress(user.id);
    const progressCareer = progressRecord ? getCareerById(progressRecord.careerId) : null;
    const progressPercent = progressRecord
      ? Math.round((progressRecord.completedMilestones.length / PREPARATION_MILESTONES.length) * 100)
      : 0;

    return { result, completeness, recommendationData, upcoming, progressRecord, progressCareer, progressPercent };
  }, [user.id]);

  const { result, completeness, recommendationData, upcoming, progressRecord, progressCareer, progressPercent } = data;

  const topThree = recommendationData.canRecommend ? recommendationData.recommendations.slice(0, 3) : [];
  const bestMatch = topThree[0] || null;

  // The first checklist item that is not done becomes the "next step".
  const nextItem = completeness.items.find((item) => !item.done);
  const firstName = user.name.split(' ')[0];

  // Chart data
  const aptitudeData = result
    ? APTITUDE_DIMENSIONS.map((dimension) => ({
        name: dimension.label.split(' ')[0],
        fullName: dimension.label,
        score: result.aptitudeScores[dimension.id] || 0,
      }))
    : [];
  const personalityData = result
    ? PERSONALITY_TRAITS.map((trait) => ({
        trait: trait.label,
        score: result.personalityScores[trait.id] || 0,
      }))
    : [];

  return (
    <div>
      {/* ---------- Welcome banner ---------- */}
      <div className="hero-banner mb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2>Welcome back, {firstName}!</h2>
            <p>
              {nextItem
                ? `Next step: ${nextItem.label.toLowerCase()}. Your profile is ${completeness.percent}% complete.`
                : 'Your profile is complete. Explore your recommendations or book a counselling session.'}
            </p>
          </div>
          {nextItem ? (
            <Button to={CHECKLIST_LINKS[nextItem.key]} variant="secondary" icon={ArrowRight}>
              Continue
            </Button>
          ) : (
            <Button to="/student/recommendations" variant="secondary" icon={Sparkles}>
              View recommendations
            </Button>
          )}
        </div>
      </div>

      {/* ---------- Stat cards ---------- */}
      <div className="stats-grid">
        <StatCard
          icon={UserCircle}
          label="Profile completion"
          value={`${completeness.percent}%`}
          hint={`${completeness.completed} of ${completeness.total} steps done`}
        />
        <StatCard
          icon={ClipboardCheck}
          tone={result ? 'success' : 'warning'}
          label="Assessment"
          value={result ? 'Completed' : 'Not taken'}
          hint={result ? formatDateTime(result.completedAt) : 'Takes about 10 minutes'}
        />
        <StatCard
          icon={Sparkles}
          tone="accent"
          label="Best career match"
          value={bestMatch ? `${bestMatch.suitability}%` : '-'}
          hint={bestMatch ? bestMatch.title : 'Complete your profile to see matches'}
        />
        <StatCard
          icon={CalendarCheck}
          tone="info"
          label="Upcoming appointments"
          value={upcoming.length}
          hint={upcoming.length > 0 ? `Next: ${formatDate(upcoming[0].date)}` : 'None booked'}
        />
      </div>

      <div className="two-col">
        {/* ---------- Left column ---------- */}
        <div className="flex flex-col gap-2">
          {/* Top matches */}
          <Card
            title="Your top career matches"
            subtitle={
              recommendationData.canRecommend
                ? `Confidence: ${recommendationData.confidence} (based on the data you have added so far)`
                : undefined
            }
            actions={
              topThree.length > 0 && (
                <Button to="/student/recommendations" variant="ghost" size="sm" icon={ArrowRight}>
                  View all
                </Button>
              )
            }
          >
            {topThree.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="No recommendations yet"
                message="Add your marks, interests and skills and take the assessment to see careers that suit you."
                action={
                  <Button to="/student/profile" className="mt-1">
                    Complete your profile
                  </Button>
                }
              />
            ) : (
              <>
                {!result && (
                  <Alert variant="info" className="mb-2">
                    These matches use your marks, interests and skills only. Take the assessment to make them
                    more accurate.
                  </Alert>
                )}
                {topThree.map((item) => {
                  const info = getSuitabilityInfo(item.suitability);
                  return (
                    <div key={item.careerId} className="list-row">
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="flex items-center gap-1 flex-wrap mb-1">
                          <span className="fw-600">
                            {item.rank}. {item.title}
                          </span>
                          <Badge variant={info.variant}>{info.label}</Badge>
                        </div>
                        <ProgressBar value={item.suitability} size="sm" tone={item.suitability >= 65 ? 'success' : ''} />
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </Card>

          {/* Assessment charts */}
          {result ? (
            <div className="grid-2">
              <Card title="Aptitude scores" subtitle="Percentage correct in each area">
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={aptitudeData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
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

              <Card title="Personality profile" subtitle="Strength of each trait">
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={personalityData} outerRadius="70%">
                      <PolarGrid stroke="#e3e7f1" />
                      <PolarAngleAxis dataKey="trait" tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value) => [`${value}%`, 'Score']} />
                      <Radar dataKey="score" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.35} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          ) : (
            <Card title="Assessment results">
              <EmptyState
                icon={ClipboardCheck}
                title="Take the aptitude and personality assessment"
                message="Your scores will appear here as charts and make your career recommendations more accurate."
                action={
                  <Button to="/student/assessment" className="mt-1">
                    Start assessment
                  </Button>
                }
              />
            </Card>
          )}
        </div>

        {/* ---------- Right column ---------- */}
        <div className="flex flex-col gap-2">
          {/* Checklist */}
          <Card title="Getting started" subtitle="Complete these steps for the best recommendations">
            <ProgressBar value={completeness.percent} tone={completeness.percent === 100 ? 'success' : ''} />
            <ul className="checklist mt-1">
              {completeness.items.map((item) => (
                <li key={item.key} className={`checklist-item ${item.done ? 'done' : ''}`}>
                  <span className="check">{item.done && <Check size={14} aria-hidden="true" />}</span>
                  {item.done ? (
                    <span className="check-label">{item.label}</span>
                  ) : (
                    <Link to={CHECKLIST_LINKS[item.key]} className="check-label">
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </Card>

          {/* Upcoming appointments */}
          <Card
            title="Upcoming appointments"
            actions={
              <Button to="/student/appointments" variant="ghost" size="sm">
                Manage
              </Button>
            }
          >
            {upcoming.length === 0 ? (
              <EmptyState
                icon={CalendarCheck}
                title="No upcoming appointments"
                message="Book a session with a counsellor to discuss your results."
                action={
                  <Button to="/student/appointments" size="sm" className="mt-1">
                    Book a counsellor
                  </Button>
                }
              />
            ) : (
              upcoming.slice(0, 3).map((item) => (
                <div key={item.id} className="list-row">
                  <div style={{ minWidth: 0 }}>
                    <div className="fw-600 truncate">{item.topic}</div>
                    <div className="text-small text-muted">
                      {item.counsellorName} · {formatDate(item.date)}, {item.timeSlot}
                    </div>
                  </div>
                  <Badge variant={STATUS_VARIANTS[item.status]}>{item.status}</Badge>
                </div>
              ))
            )}
          </Card>

          {/* Career preparation progress */}
          <Card
            title="Career preparation"
            actions={
              <Button to="/student/progress" variant="ghost" size="sm">
                Open tracker
              </Button>
            }
          >
            {progressRecord && progressCareer ? (
              <>
                <div className="fw-600 mb-1">{progressCareer.title}</div>
                <ProgressBar
                  value={progressPercent}
                  label={`${progressRecord.completedMilestones.length} of ${PREPARATION_MILESTONES.length} milestones`}
                  tone={progressPercent === 100 ? 'success' : ''}
                />
              </>
            ) : (
              <EmptyState
                icon={TrendingUp}
                title="No career goal chosen"
                message="Pick a career in the Progress Tracker to start tracking your preparation."
              />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}