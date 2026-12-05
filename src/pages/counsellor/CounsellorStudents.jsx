// src/pages/counsellor/CounsellorStudents.jsx
// ---------------------------------------------------------------------------
// Counsellor "Students" page (route "/counsellor/students").
//
// List view   - every registered student with search and an assessment filter.
// Detail view - one student, five tabs:
//     Overview, Assessment, Recommendations, Progress, Counselling.
//
// Everything is read-only here and comes from localStorage through the
// services. Approving requests and writing notes happens on the
// "Requests & Sessions" page.
// ---------------------------------------------------------------------------

import { useMemo, useState } from 'react';
import { ArrowLeft, Eye, Users, UserCircle, ClipboardCheck, Sparkles, Target, MessageSquare } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  getUsersByRole,
  getUserById,
  getProfile,
  getLatestResult,
  getResultsForStudent,
  getNotesForStudent,
  getProgress,
  getCareerById,
} from '../../services/storage';
import {
  getProfileCompleteness,
  getRecommendationsForStudent,
  getSuitabilityInfo,
  getScoreLevel,
} from '../../services/recommendationEngine';
import {
  getAppointmentsForCounsellor,
  STATUS_VARIANTS,
  formatDate,
  formatDateTime,
} from '../../services/appointments';
import {
  SUBJECTS,
  APTITUDE_DIMENSIONS,
  PERSONALITY_TRAITS,
  getInterestLabel,
  getSkillLabel,
} from '../../data/careers';
import { PREPARATION_MILESTONES } from '../../data/demoData';
import {
  PageHeader,
  Card,
  Tabs,
  Button,
  Badge,
  Avatar,
  TagList,
  SearchInput,
  Select,
  DataTable,
  ProgressBar,
  InfoGrid,
  InfoItem,
  Alert,
  EmptyState,
} from '../../components/ui';

const DETAIL_TABS = [
  { id: 'overview', label: 'Overview', icon: UserCircle },
  { id: 'assessment', label: 'Assessment', icon: ClipboardCheck },
  { id: 'recommendations', label: 'Recommendations', icon: Sparkles },
  { id: 'progress', label: 'Progress', icon: Target },
  { id: 'counselling', label: 'Counselling', icon: MessageSquare },
];

const CONFIDENCE_VARIANT = { High: 'success', Medium: 'warning', Low: 'neutral' };

// Bar colour for a 0-100 score.
const toneFor = (score) => (score >= 75 ? 'success' : score >= 50 ? '' : 'warning');

// ---------- Student detail ----------

function StudentDetail({ studentId, counsellorId, onBack }) {
  const [tab, setTab] = useState('overview');

  const info = useMemo(
    () => ({
      student: getUserById(studentId),
      profile: getProfile(studentId),
      result: getLatestResult(studentId),
      attempts: getResultsForStudent(studentId).length,
      recommendationData: getRecommendationsForStudent(studentId),
      progress: getProgress(studentId),
      appointments: getAppointmentsForCounsellor(counsellorId).filter((item) => item.studentId === studentId),
      notes: getNotesForStudent(studentId).filter((note) => note.counsellorId === counsellorId),
    }),
    [studentId, counsellorId]
  );

  const { student, profile, result, attempts, recommendationData, progress, appointments, notes } = info;

  if (!student) {
    return (
      <div>
        <PageHeader title="Student not found" actions={<Button variant="secondary" icon={ArrowLeft} onClick={onBack}>Back to students</Button>} />
        <Card>
          <EmptyState icon={Users} title="This student no longer exists" message="The account may have been removed by the administrator." />
        </Card>
      </div>
    );
  }

  const completeness = getProfileCompleteness(profile, result);
  const statedGoal = profile.careerGoal ? getCareerById(profile.careerGoal) : null;
  const trackedCareer = progress ? getCareerById(progress.careerId) : null;
  const completedMilestones = progress ? progress.completedMilestones : [];
  const progressPercent = progress
    ? Math.round((completedMilestones.length / PREPARATION_MILESTONES.length) * 100)
    : 0;
  const topCareers = recommendationData.canRecommend ? recommendationData.recommendations.slice(0, 5) : [];

  const tabs = DETAIL_TABS.map((item) =>
    item.id === 'counselling' ? { ...item, count: appointments.length } : item
  );

  const appointmentColumns = [
    {
      key: 'topic',
      header: 'Topic',
      render: (row) => <span className="fw-600">{row.topic}</span>,
    },
    {
      key: 'when',
      header: 'Date & time',
      render: (row) => (
        <span className="nowrap">
          {formatDate(row.date)}, {row.timeSlot}
        </span>
      ),
    },
    { key: 'mode', header: 'Mode' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={STATUS_VARIANTS[row.status]}>{row.status}</Badge>,
    },
  ];

  return (
    <div>
      <PageHeader
        title={student.name}
        subtitle={`${student.email}${student.phone ? ` · ${student.phone}` : ''}`}
        actions={
          <Button variant="secondary" icon={ArrowLeft} onClick={onBack}>
            Back to students
          </Button>
        }
      />

      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {/* ---------- Overview ---------- */}
      {tab === 'overview' && (
        <div className="flex flex-col gap-2">
          <Card title="Personal details">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <Avatar name={student.name} size="lg" />
              <div style={{ flex: 1, minWidth: 220 }}>
                <ProgressBar
                  label="Profile completion"
                  value={completeness.percent}
                  tone={completeness.percent === 100 ? 'success' : ''}
                />
                <div className="text-small text-muted mt-1">
                  {completeness.completed} of {completeness.total} steps done
                </div>
              </div>
            </div>
            <InfoGrid>
              <InfoItem label="Date of birth">{profile.dateOfBirth ? formatDate(profile.dateOfBirth) : ''}</InfoItem>
              <InfoItem label="Gender">{profile.gender}</InfoItem>
              <InfoItem label="School / college">{profile.institution}</InfoItem>
              <InfoItem label="Education level">{profile.educationLevel}</InfoItem>
              <InfoItem label="City">{profile.city}</InfoItem>
              <InfoItem label="Stated career goal">{statedGoal ? statedGoal.title : ''}</InfoItem>
            </InfoGrid>
            {profile.about && (
              <>
                <div className="career-section-title">About</div>
                <p className="mb-0">{profile.about}</p>
              </>
            )}
          </Card>

          <div className="grid-2">
            <Card title="Academic marks">
              {SUBJECTS.map((subject) => {
                const mark = profile.marks ? profile.marks[subject.id] : undefined;
                const hasMark = typeof mark === 'number';
                return (
                  <div key={subject.id} className="mb-2">
                    {hasMark ? (
                      <ProgressBar label={subject.label} value={mark} tone={toneFor(mark)} />
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className="fw-600">{subject.label}</span>
                        <span className="text-small text-faint">Not entered</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </Card>

            <Card title="Interests and skills">
              <div className="career-section-title" style={{ marginTop: 0 }}>
                Interests
              </div>
              {(profile.interests || []).length > 0 ? (
                <TagList items={profile.interests.map(getInterestLabel)} />
              ) : (
                <span className="text-small text-faint">None selected yet</span>
              )}
              <div className="career-section-title">Skills</div>
              {(profile.skills || []).length > 0 ? (
                <TagList items={profile.skills.map(getSkillLabel)} />
              ) : (
                <span className="text-small text-faint">None selected yet</span>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* ---------- Assessment ---------- */}
      {tab === 'assessment' &&
        (!result ? (
          <Card>
            <EmptyState
              icon={ClipboardCheck}
              title="Assessment not taken"
              message={`${student.name} has not completed the aptitude and personality assessment yet.`}
            />
          </Card>
        ) : (
          <div>
            <p className="text-muted">
              Latest attempt completed {formatDateTime(result.completedAt)}. Attempts so far: {attempts}.
            </p>
            <div className="grid-2">
              <Card title="Aptitude scores">
                {APTITUDE_DIMENSIONS.map((dimension) => {
                  const score = result.aptitudeScores[dimension.id] || 0;
                  const level = getScoreLevel(score);
                  return (
                    <div key={dimension.id} className="mb-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="fw-600">{dimension.label}</span>
                        <Badge variant={level.variant}>{level.label}</Badge>
                      </div>
                      <ProgressBar value={score} tone={toneFor(score)} />
                    </div>
                  );
                })}
              </Card>
              <Card title="Personality scores">
                {PERSONALITY_TRAITS.map((trait) => {
                  const score = result.personalityScores[trait.id] || 0;
                  const level = getScoreLevel(score);
                  return (
                    <div key={trait.id} className="mb-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="fw-600">{trait.label}</span>
                        <Badge variant={level.variant}>{level.label}</Badge>
                      </div>
                      <ProgressBar value={score} tone={toneFor(score)} />
                    </div>
                  );
                })}
              </Card>
            </div>
          </div>
        ))}

      {/* ---------- Recommendations ---------- */}
      {tab === 'recommendations' &&
        (topCareers.length === 0 ? (
          <Card>
            <EmptyState
              icon={Sparkles}
              title="No recommendations yet"
              message="The student needs to add marks, interests, skills or take the assessment first."
            />
          </Card>
        ) : (
          <div>
            <div className="flex items-center gap-1 flex-wrap mb-2">
              <span className="text-muted">Top 5 careers, calculated from the student&apos;s saved data.</span>
              <Badge variant={CONFIDENCE_VARIANT[recommendationData.confidence]}>
                {recommendationData.confidence} confidence
              </Badge>
            </div>
            {recommendationData.missing.length > 0 && (
              <Alert variant="info" className="mb-2">
                Not yet provided by the student: {recommendationData.missing.join(', ')}.
              </Alert>
            )}
            {topCareers.map((item) => {
              const suitability = getSuitabilityInfo(item.suitability);
              return (
                <div key={item.careerId} className="card career-card">
                  <div className="career-card-head">
                    <div className="career-title-row">
                      <span className={`rank-badge ${item.rank === 1 ? 'rank-1' : ''}`}>{item.rank}</span>
                      <div>
                        <h3 className="mb-0">{item.title}</h3>
                        <Badge variant="neutral">{item.category}</Badge>
                      </div>
                    </div>
                    <div className="suitability">
                      <div className="suitability-value">{item.suitability}%</div>
                      <div className="suitability-label">
                        <Badge variant={suitability.variant}>{suitability.label}</Badge>
                      </div>
                    </div>
                  </div>
                  <ProgressBar value={item.suitability} showValue={false} tone={toneFor(item.suitability)} />
                  <div className="career-section-title">Why it matches</div>
                  <div className="why-box">{item.explanation}</div>
                  {item.courses.length > 0 && (
                    <>
                      <div className="career-section-title">Suggested courses</div>
                      <TagList items={item.courses.map((course) => course.name)} />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ))}

      {/* ---------- Progress ---------- */}
      {tab === 'progress' && (
        <div className="grid-2">
          <Card title="Career preparation">
            {progress && trackedCareer ? (
              <>
                <div className="fw-600 mb-1">{trackedCareer.title}</div>
                <ProgressBar
                  label={`${completedMilestones.length} of ${PREPARATION_MILESTONES.length} milestones`}
                  value={progressPercent}
                  tone={progressPercent === 100 ? 'success' : ''}
                />
                <ul className="checklist mt-1">
                  {PREPARATION_MILESTONES.map((milestone) => {
                    const done = completedMilestones.includes(milestone.id);
                    return (
                      <li key={milestone.id} className={`checklist-item ${done ? 'done' : ''}`}>
                        <span className="check">{done && '✓'}</span>
                        <span className="check-label">{milestone.label}</span>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <EmptyState
                icon={Target}
                title="No career goal chosen"
                message="The student has not started tracking preparation for a career yet."
              />
            )}
          </Card>
          <Card title="Goals">
            <InfoGrid>
              <InfoItem label="Stated career goal">{statedGoal ? statedGoal.title : ''}</InfoItem>
              <InfoItem label="Tracking now">{trackedCareer ? trackedCareer.title : ''}</InfoItem>
              <InfoItem label="Top recommendation">{topCareers[0] ? `${topCareers[0].title} (${topCareers[0].suitability}%)` : ''}</InfoItem>
            </InfoGrid>
          </Card>
        </div>
      )}

      {/* ---------- Counselling ---------- */}
      {tab === 'counselling' && (
        <div className="flex flex-col gap-2">
          <Card
            padded={false}
            title="Appointments with you"
            actions={
              <Button to="/counsellor/sessions" variant="secondary" size="sm">
                Open requests & sessions
              </Button>
            }
          >
            <DataTable
              columns={appointmentColumns}
              rows={appointments}
              emptyIcon={MessageSquare}
              emptyTitle="No appointments yet"
              emptyMessage="This student has not booked a session with you."
            />
          </Card>

          <Card title="Your counselling notes" subtitle="Private notes are visible only to you.">
            {notes.length === 0 ? (
              <p className="text-muted text-small mb-0">You have not written any notes for this student yet.</p>
            ) : (
              notes.map((note) => (
                <div key={note.id} className={`note-card ${note.visibleToStudent ? '' : 'private'}`}>
                  <div>{note.content}</div>
                  <div className="note-meta">
                    <Badge variant={note.visibleToStudent ? 'success' : 'warning'}>
                      {note.visibleToStudent ? 'Shared with student' : 'Private'}
                    </Badge>
                    {formatDateTime(note.createdAt)}
                  </div>
                </div>
              ))
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

// ---------- Student list ----------

// Reads every student together with the summary values shown in the table.
const loadStudents = (counsellorId) => {
  const myAppointments = getAppointmentsForCounsellor(counsellorId);
  return getUsersByRole('student').map((student) => {
    const profile = getProfile(student.id);
    const result = getLatestResult(student.id);
    return {
      ...student,
      profile,
      result,
      completeness: getProfileCompleteness(profile, result),
      appointmentCount: myAppointments.filter((item) => item.studentId === student.id).length,
    };
  });
};

const matchesSearch = (search, fields) => {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return fields.some((field) => String(field || '').toLowerCase().includes(query));
};

export default function CounsellorStudents() {
  const { user } = useAuth();
  const students = useMemo(() => loadStudents(user.id), [user.id]);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  if (selectedId) {
    return <StudentDetail studentId={selectedId} counsellorId={user.id} onBack={() => setSelectedId(null)} />;
  }

  const rows = students.filter(
    (student) =>
      (filter === '' || (filter === 'done' ? Boolean(student.result) : !student.result)) &&
      matchesSearch(search, [student.name, student.email, student.profile.institution, student.profile.city])
  );

  const columns = [
    {
      key: 'name',
      header: 'Student',
      render: (row) => (
        <div className="flex items-center gap-1">
          <Avatar name={row.name} />
          <div>
            <div className="fw-600">
              {row.name} {row.status !== 'active' && <Badge variant="neutral">Inactive</Badge>}
            </div>
            <div className="text-small text-muted">{row.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'education',
      header: 'Education',
      render: (row) => (
        <div>
          {row.profile.educationLevel || '-'}
          <div className="text-small text-muted">{row.profile.institution || ''}</div>
        </div>
      ),
    },
    {
      key: 'profile',
      header: 'Profile',
      render: (row) => (
        <div style={{ minWidth: 120 }}>
          <ProgressBar value={row.completeness.percent} size="sm" />
        </div>
      ),
    },
    {
      key: 'assessment',
      header: 'Assessment',
      render: (row) =>
        row.result ? <Badge variant="success">Completed</Badge> : <Badge variant="neutral">Not taken</Badge>,
    },
    { key: 'appointmentCount', header: 'Appointments' },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Button variant="secondary" size="sm" icon={Eye} onClick={() => setSelectedId(row.id)}>
          View
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Students"
        subtitle="Review each student's profile, assessment results, recommendations and progress."
      />

      <Card
        padded={false}
        title={`Registered students (${rows.length})`}
        actions={
          <div className="flex gap-1 flex-wrap items-center">
            <SearchInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search students..."
            />
            <div style={{ minWidth: 200 }}>
              <Select
                aria-label="Filter by assessment"
                placeholder="All students"
                options={[
                  { value: 'done', label: 'Assessment completed' },
                  { value: 'pending', label: 'Assessment not taken' },
                ]}
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              />
            </div>
          </div>
        }
      >
        <DataTable
          columns={columns}
          rows={rows}
          emptyIcon={Users}
          emptyTitle="No students found"
          emptyMessage="Try a different search or filter."
        />
      </Card>
    </div>
  );
}