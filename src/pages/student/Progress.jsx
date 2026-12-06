// src/pages/student/Progress.jsx
// ---------------------------------------------------------------------------
// Career preparation tracker (route "/student/progress").
//
// Data: one record per student in localStorage (storage.js):
//   { studentId, careerId, completedMilestones: [milestoneId, ...],
//     resumeAnalysis?: { ...result of the resume skill match... } }
// The milestones come from PREPARATION_MILESTONES in data/demoData.js and
// are the same for every career. The dashboard and the Recommendations page
// read and write the same record.
//
// Views:
//   picker  - choose a career goal (ranked by suitability when data exists)
//   tracker - resume skill match, milestones, skills to build and courses
//
// Resume skill match: once a career is chosen, the student can upload a
// resume (components/ResumeMatch.jsx). The RESULT is saved on the same
// record as `resumeAnalysis`. Choosing a different career replaces the record
// (see applyCareer), which also clears the old resume result, because the
// match is specific to one career.
// ---------------------------------------------------------------------------

import { useMemo, useState } from 'react';
import { Target, Trophy, RefreshCw, Check, ArrowLeft, FileText } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getProgress, saveProgress, getCareers, getCourses, getProfile } from '../../services/storage';
import { getRecommendationsForStudent, getSuitabilityInfo } from '../../services/recommendationEngine';
import { getCareerCourses, getSkillLabel } from '../../data/careers';
import { PREPARATION_MILESTONES } from '../../data/demoData';
import ResumeMatch from '../../components/ResumeMatch';
import {
  PageHeader,
  Card,
  StatCard,
  Button,
  Badge,
  ProgressBar,
  TagList,
  Alert,
  EmptyState,
  ConfirmDialog,
} from '../../components/ui';

export default function Progress() {
  const { user } = useAuth();
  const toast = useToast();

  const careers = useMemo(() => getCareers(), []);
  const courses = useMemo(() => getCourses(), []);
  const profile = useMemo(() => getProfile(user.id), [user.id]);
  const recommendationData = useMemo(() => getRecommendationsForStudent(user.id), [user.id]);

  const [record, setRecord] = useState(() => getProgress(user.id));
  const [choosing, setChoosing] = useState(false);
  const [pendingCareer, setPendingCareer] = useState(null);

  // The chosen career (null if none was chosen, or the Admin deleted it).
  const career = record ? careers.find((item) => item.id === record.careerId) || null : null;
  const careerWasRemoved = Boolean(record) && !career;

  // careerId -> suitability %, only when the student has enough data.
  const suitabilityById = useMemo(() => {
    const map = {};
    if (recommendationData.canRecommend) {
      recommendationData.recommendations.forEach((item) => {
        map[item.careerId] = item.suitability;
      });
    }
    return map;
  }, [recommendationData]);

  // ---------- Choosing a career ----------

  const applyCareer = (careerToTrack) => {
    // A new record: milestones and any resume result belong to the old career.
    const saved = saveProgress({ studentId: user.id, careerId: careerToTrack.id, completedMilestones: [] });
    setRecord(saved);
    setChoosing(false);
    setPendingCareer(null);
    toast.success(`${careerToTrack.title} is now your career goal.`);
  };

  const handleChoose = (careerToTrack) => {
    if (record && record.careerId === careerToTrack.id && career) {
      setChoosing(false);
      return;
    }
    // Switching goals resets the ticked milestones, so ask first.
    if (career && record.completedMilestones.length > 0) {
      setPendingCareer(careerToTrack);
      return;
    }
    applyCareer(careerToTrack);
  };

  // ---------- Picker view ----------

  if (!career || choosing) {
    // Best matches first when scores exist, otherwise alphabetical.
    const sorted = [...careers].sort((a, b) => {
      const scoreA = suitabilityById[a.id];
      const scoreB = suitabilityById[b.id];
      if (scoreA !== undefined && scoreB !== undefined && scoreA !== scoreB) return scoreB - scoreA;
      return a.title.localeCompare(b.title);
    });

    return (
      <div>
        <PageHeader
          title="Progress Tracker"
          subtitle="Pick the career you want to work towards and track your preparation step by step."
          actions={
            career && (
              <Button variant="secondary" icon={ArrowLeft} onClick={() => setChoosing(false)}>
                Back to tracker
              </Button>
            )
          }
        />

        {careerWasRemoved && (
          <Alert variant="warning" className="mb-2">
            The career you were tracking is no longer available. Please choose a new career goal.
          </Alert>
        )}

        {!recommendationData.canRecommend && (
          <Alert variant="info" className="mb-2">
            Complete your profile and the assessment to see how well each career suits you. You can still choose
            any career below.
          </Alert>
        )}

        {sorted.length === 0 ? (
          <Card>
            <EmptyState
              icon={Target}
              title="No careers available"
              message="There are no careers in the system yet. Please check back later."
            />
          </Card>
        ) : (
          <div className="grid-auto">
            {sorted.map((item) => {
              const suitability = suitabilityById[item.id];
              const info = suitability !== undefined ? getSuitabilityInfo(suitability) : null;
              const isCurrent = career && career.id === item.id;
              return (
                <div key={item.id} className="card card-hover card-body flex flex-col">
                  <div className="flex items-start justify-between gap-1 mb-1">
                    <div>
                      <h3 className="mb-0">{item.title}</h3>
                      <div className="flex items-center gap-1 flex-wrap" style={{ marginTop: 4 }}>
                        <Badge variant="neutral">{item.category}</Badge>
                        {profile.careerGoal === item.id && <Badge variant="primary">Your stated goal</Badge>}
                        {isCurrent && <Badge variant="success">Tracking now</Badge>}
                      </div>
                    </div>
                    {info && <Badge variant={info.variant}>{suitability}% match</Badge>}
                  </div>
                  <p className="text-muted text-small flex-1">{item.description}</p>
                  <Button
                    variant={isCurrent ? 'secondary' : 'primary'}
                    size="sm"
                    icon={Target}
                    onClick={() => handleChoose(item)}
                  >
                    {isCurrent ? 'Keep this career' : 'Choose this career'}
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        <ConfirmDialog
          isOpen={Boolean(pendingCareer)}
          title="Change your career goal?"
          message={
            pendingCareer
              ? `Switching to ${pendingCareer.title} will reset the milestones you have ticked and your resume result for ${career ? career.title : 'your current goal'}.`
              : ''
          }
          confirmLabel="Switch goal"
          confirmVariant="primary"
          cancelLabel="Keep current goal"
          onConfirm={() => applyCareer(pendingCareer)}
          onCancel={() => setPendingCareer(null)}
        />
      </div>
    );
  }

  // ---------- Tracker view ----------

  const total = PREPARATION_MILESTONES.length;
  const completedCount = PREPARATION_MILESTONES.filter((milestone) =>
    record.completedMilestones.includes(milestone.id)
  ).length;
  const percent = Math.round((completedCount / total) * 100);

  const toggleMilestone = (milestoneId) => {
    const wasDone = record.completedMilestones.includes(milestoneId);
    const next = wasDone
      ? record.completedMilestones.filter((id) => id !== milestoneId)
      : [...record.completedMilestones, milestoneId];
    // The spread keeps every other field of the record, including resumeAnalysis.
    const saved = saveProgress({ ...record, completedMilestones: next });
    setRecord(saved);

    const nowComplete = PREPARATION_MILESTONES.every((milestone) => next.includes(milestone.id));
    if (nowComplete && !wasDone) toast.success('All milestones complete. Great work!');
  };

  // ---------- Resume skill match ----------

  // Only a result made for the career being tracked counts.
  const resumeAnalysis =
    record.resumeAnalysis && record.resumeAnalysis.careerId === career.id ? record.resumeAnalysis : null;

  // Both handlers re-read the stored record first, so a milestone ticked while
  // a resume was being read is not lost.
  const handleResumeAnalysed = (analysis) => {
    const latest = getProgress(user.id);
    if (!latest || latest.careerId !== analysis.careerId) return; // the goal changed while reading
    setRecord(saveProgress({ ...latest, resumeAnalysis: analysis }));
  };

  const handleResumeRemoved = () => {
    const latest = getProgress(user.id);
    if (!latest) return;
    const next = { ...latest };
    delete next.resumeAnalysis;
    setRecord(saveProgress(next));
  };

  // Required skills split by what the student already has (from the profile).
  const requiredIds = career.requiredSkills || [];
  const haveSkills = requiredIds.filter((id) => (profile.skills || []).includes(id));
  const missingSkills = requiredIds.filter((id) => !(profile.skills || []).includes(id));
  const careerCourses = getCareerCourses(career, courses);
  const suitability = suitabilityById[career.id];

  return (
    <div>
      <PageHeader
        title="Progress Tracker"
        subtitle={`Your preparation plan for ${career.title}.`}
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={() => setChoosing(true)}>
            Change career
          </Button>
        }
      />

      <div className="stats-grid">
        <StatCard icon={Target} label="Career goal" value={career.title} hint={career.category} />
        <StatCard
          icon={Check}
          tone="success"
          label="Milestones completed"
          value={`${completedCount} / ${total}`}
          hint={`${percent}% of your plan`}
        />
        <StatCard
          icon={Trophy}
          tone="accent"
          label="Skills you already have"
          value={`${haveSkills.length} / ${requiredIds.length}`}
          hint={suitability !== undefined ? `Your suitability: ${suitability}%` : 'Required for this career'}
        />
        <StatCard
          icon={FileText}
          tone="info"
          label="Resume match"
          value={resumeAnalysis ? `${resumeAnalysis.matchPercent}%` : 'Not checked'}
          hint={
            resumeAnalysis
              ? `${resumeAnalysis.matched.length} of ${resumeAnalysis.totalSkills} skills found`
              : 'Upload your resume below'
          }
        />
      </div>

      {percent === 100 && (
        <Alert variant="success" className="mb-2">
          You have completed every milestone for {career.title}. Book a counselling session to plan your next
          steps.
        </Alert>
      )}

      {/* ---------- Resume skill match ---------- */}
      <div className="mb-3">
        <ResumeMatch
          key={career.id}
          career={career}
          analysis={resumeAnalysis}
          onAnalysed={handleResumeAnalysed}
          onRemove={handleResumeRemoved}
        />
      </div>

      <div className="two-col">
        {/* ---------- Milestones ---------- */}
        <Card title="Preparation milestones" subtitle="Click a milestone to mark it as done. Your progress is saved automatically.">
          <ProgressBar value={percent} tone={percent === 100 ? 'success' : ''} />
          <ul className="checklist mt-1">
            {PREPARATION_MILESTONES.map((milestone) => {
              const done = record.completedMilestones.includes(milestone.id);
              return (
                <li key={milestone.id}>
                  <button
                    type="button"
                    className={`milestone checklist-item ${done ? 'done' : ''}`}
                    onClick={() => toggleMilestone(milestone.id)}
                    aria-pressed={done}
                  >
                    <span className="check">{done && <Check size={14} aria-hidden="true" />}</span>
                    <span className="check-label">{milestone.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        {/* ---------- Skills and courses ---------- */}
        <div className="flex flex-col gap-2">
          <Card
            title="Skills for this career"
            subtitle="Based on the skills you selected on your profile"
            actions={
              missingSkills.length > 0 && (
                <Button to="/student/profile" variant="ghost" size="sm">
                  Update skills
                </Button>
              )
            }
          >
            <div className="text-small text-muted mb-1">You already have</div>
            {haveSkills.length > 0 ? (
              <TagList items={haveSkills.map(getSkillLabel)} variant="match" />
            ) : (
              <p className="text-small text-faint mb-0">None of the required skills are on your profile yet.</p>
            )}

            <div className="text-small text-muted mt-2 mb-1">Skills to build</div>
            {missingSkills.length > 0 ? (
              <TagList items={missingSkills.map(getSkillLabel)} variant="missing" />
            ) : (
              <p className="text-small text-faint mb-0">You already have every required skill.</p>
            )}
          </Card>

          <Card title="Suggested courses">
            {careerCourses.length === 0 ? (
              <p className="text-muted text-small mb-0">No courses are listed for this career yet.</p>
            ) : (
              <ul className="course-list">
                {careerCourses.map((course) => (
                  <li key={course.id}>
                    <span className="fw-600">{course.name}</span>{' '}
                    <span className="text-muted">
                      ({course.level}, {course.duration})
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Button to="/student/explore" variant="secondary" size="sm" className="mt-1">
              Explore courses and colleges
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}