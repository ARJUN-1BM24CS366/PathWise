// src/services/recommendationEngine.js
// ---------------------------------------------------------------------------
// PathWise career recommendation engine (runs entirely in the browser).
//
// 1. Assessment scoring   - turns raw answers into 0-100 scores and saves them
// 2. Component scoring    - academic, aptitude, personality, interests, skills
// 3. Suitability          - weighted combination, re-balanced for missing data
// 4. Explanations         - plain-English reasons built from the student's data
// 5. Helpers for pages    - completeness checklist, labels for scores
//
// Nothing here is random: the same profile and assessment always give the
// same percentages.
// ---------------------------------------------------------------------------

import {
  SUBJECTS,
  APTITUDE_DIMENSIONS,
  PERSONALITY_TRAITS,
  getSubjectLabel,
  getAptitudeLabel,
  getTraitLabel,
  getInterestLabel,
  getSkillLabel,
  getCareerCourses,
} from '../data/careers';
import { APTITUDE_QUESTIONS, PERSONALITY_QUESTIONS } from '../data/questions';
import { getProfile, getLatestResult, getCareers, getCourses, saveResult } from './storage';

// ---------- Weights used to combine the five components ----------
// They add up to 1. If a component has no data, the others are re-scaled.

export const COMPONENT_WEIGHTS = {
  academic: 0.3,
  aptitude: 0.25,
  personality: 0.15,
  interests: 0.15,
  skills: 0.15,
};

export const COMPONENT_LABELS = {
  academic: 'Academic marks',
  aptitude: 'Aptitude',
  personality: 'Personality',
  interests: 'Interests',
  skills: 'Skills',
};

// ---------- Small helpers ----------

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);

const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, value));

// "A", "A and B", "A, B and C"
const joinList = (items) => {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
};

// Marks from forms may be saved as strings. Keep only valid numbers.
const getEnteredMarks = (marks) => {
  const entered = {};
  Object.entries(marks || {}).forEach(([subjectId, raw]) => {
    const value = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
    if (isNumber(value)) entered[subjectId] = clamp(value);
  });
  return entered;
};

// Weighted average of `values` using `weights`, counting only ids that have a
// value. Returns null if nothing overlaps.
const weightedAverage = (weights, values) => {
  let total = 0;
  let weightSum = 0;
  Object.entries(weights || {}).forEach(([id, weight]) => {
    const value = values ? values[id] : undefined;
    if (isNumber(value) && isNumber(weight)) {
      total += value * weight;
      weightSum += weight;
    }
  });
  return weightSum > 0 ? total / weightSum : null;
};

// ---------- 1. Assessment scoring ----------

// answers: { [questionId]: selectedOptionIndex }
// Score per dimension = correct answers / questions in that dimension * 100.
export const calculateAptitudeScores = (answers = {}) => {
  const scores = {};
  APTITUDE_DIMENSIONS.forEach((dimension) => {
    const questions = APTITUDE_QUESTIONS.filter((q) => q.dimension === dimension.id);
    const correct = questions.filter((q) => answers[q.id] === q.correctIndex).length;
    scores[dimension.id] = questions.length ? Math.round((correct / questions.length) * 100) : 0;
  });
  return scores;
};

// answers: { [questionId]: 1-5 }
// Score per trait = (average answer - 1) / 4 * 100.
export const calculatePersonalityScores = (answers = {}) => {
  const scores = {};
  PERSONALITY_TRAITS.forEach((trait) => {
    const values = PERSONALITY_QUESTIONS.filter((q) => q.trait === trait.id)
      .map((q) => Number(answers[q.id]))
      .filter((value) => value >= 1 && value <= 5);
    if (values.length === 0) {
      scores[trait.id] = 0;
      return;
    }
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    scores[trait.id] = Math.round(((average - 1) / 4) * 100);
  });
  return scores;
};

// Scores both assessments and saves a new AssessmentResult for the student.
// Returns the saved result (with id and completedAt).
export const submitAssessment = (studentId, aptitudeAnswers, personalityAnswers) =>
  saveResult({
    studentId,
    aptitudeScores: calculateAptitudeScores(aptitudeAnswers),
    personalityScores: calculatePersonalityScores(personalityAnswers),
  });

// ---------- 2. Component scores (each returns 0-100, or null if no data) ----------

const scoreAcademic = (career, marks) => {
  if (Object.keys(marks).length === 0) return null;
  const weighted = weightedAverage(career.subjectWeights, marks);
  if (weighted !== null) return weighted;
  // The student's subjects do not overlap with this career's weights:
  // fall back to the plain average of all marks entered.
  const values = Object.values(marks);
  return values.reduce((sum, value) => sum + value, 0) / values.length;
};

const scoreAptitude = (career, result) =>
  result ? weightedAverage(career.aptitudeWeights, result.aptitudeScores) : null;

const scorePersonality = (career, result) =>
  result ? weightedAverage(career.personalityWeights, result.personalityScores) : null;

// Share of the career's list that the student also has (used for interests and skills).
const scoreOverlap = (careerList, studentList) => {
  if (!Array.isArray(careerList) || careerList.length === 0) return null;
  if (!Array.isArray(studentList) || studentList.length === 0) return null;
  const matched = careerList.filter((id) => studentList.includes(id)).length;
  return (matched / careerList.length) * 100;
};

// ---------- 3. Suitability ----------

// Combines the available components using COMPONENT_WEIGHTS, re-scaled so the
// weights of the available components add up to 100%.
const combineScores = (breakdown) => {
  let total = 0;
  let weightSum = 0;
  Object.keys(COMPONENT_WEIGHTS).forEach((key) => {
    if (breakdown[key] !== null) {
      total += breakdown[key] * COMPONENT_WEIGHTS[key];
      weightSum += COMPONENT_WEIGHTS[key];
    }
  });
  return weightSum === 0 ? 0 : clamp(Math.round(total / weightSum));
};

// ---------- 4. Explanations ----------

// Builds the "why this career matches" reasons and the "areas to improve" list.
const buildExplanation = (career, context, breakdown) => {
  const { marks, result, interests, skills } = context;
  const reasons = [];
  const improvements = [];

  // Subjects: strong marks in subjects that matter for this career.
  const subjectEntries = Object.entries(career.subjectWeights || {});
  const strongSubjects = subjectEntries
    .filter(([id, weight]) => weight >= 0.2 && marks[id] >= 75)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => `${getSubjectLabel(id)} (${Math.round(marks[id])}%)`);
  if (strongSubjects.length > 0) {
    reasons.push(`Your strong marks in ${joinList(strongSubjects)} are important for this career.`);
  } else if (breakdown.academic !== null) {
    reasons.push(`Your marks in this career's key subjects work out to ${breakdown.academic}%.`);
  }
  const weakSubjects = subjectEntries
    .filter(([id, weight]) => weight >= 0.25 && isNumber(marks[id]) && marks[id] < 60)
    .map(([id]) => getSubjectLabel(id));
  if (weakSubjects.length > 0) {
    improvements.push(`Strengthen your ${joinList(weakSubjects)} marks.`);
  }

  // Aptitude: scores in the dimensions this career relies on.
  if (result) {
    const aptitudeEntries = Object.entries(career.aptitudeWeights || {});
    const strongAptitude = aptitudeEntries
      .filter(([id, weight]) => weight >= 0.25 && result.aptitudeScores[id] >= 60)
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => `${getAptitudeLabel(id)} (${result.aptitudeScores[id]}%)`);
    if (strongAptitude.length > 0) {
      reasons.push(`Your aptitude results are strong in ${joinList(strongAptitude)}, which this career relies on.`);
    }
    const weakAptitude = aptitudeEntries
      .filter(([id, weight]) => weight >= 0.25 && result.aptitudeScores[id] < 50)
      .map(([id]) => getAptitudeLabel(id));
    if (weakAptitude.length > 0) {
      improvements.push(`Practise ${joinList(weakAptitude)} to improve your fit.`);
    }

    // Personality: traits that this career rewards.
    const strongTraits = Object.entries(career.personalityWeights || {})
      .filter(([id, weight]) => weight >= 0.25 && result.personalityScores[id] >= 60)
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => `${getTraitLabel(id)} (${result.personalityScores[id]}%)`);
    if (strongTraits.length > 0) {
      reasons.push(`Your personality profile is high in ${joinList(strongTraits)}, which suits the day-to-day work.`);
    }
  }

  // Interests
  const matchedInterests = (career.interests || []).filter((id) => interests.includes(id));
  if (matchedInterests.length > 0) {
    reasons.push(`You are interested in ${joinList(matchedInterests.map(getInterestLabel))}, which matches the focus of this career.`);
  }

  // Skills
  const matchedSkills = (career.requiredSkills || []).filter((id) => skills.includes(id));
  const missingSkills = (career.requiredSkills || []).filter((id) => !skills.includes(id));
  if (matchedSkills.length > 0) {
    reasons.push(`You already have ${joinList(matchedSkills.map(getSkillLabel))} among the skills this career needs.`);
  }
  if (skills.length > 0 && missingSkills.length > 0) {
    improvements.push(`Build skills in ${joinList(missingSkills.slice(0, 3).map(getSkillLabel))}.`);
  }

  const explanation =
    reasons.length > 0
      ? reasons.join(' ')
      : 'This career overlaps only a little with your current marks, interests and skills, so it is not a strong match yet.';

  return {
    reasons,
    explanation,
    improvements,
    matchedInterests: matchedInterests.map(getInterestLabel),
    matchedSkills: matchedSkills.map(getSkillLabel),
    missingSkills: missingSkills.map(getSkillLabel),
  };
};

// ---------- 5. Main functions ----------

// Which inputs the student has provided so far.
export const getReadiness = (profile, result) => {
  const marks = getEnteredMarks(profile && profile.marks);
  const readiness = {
    marks: Object.keys(marks).length > 0,
    interests: Boolean(profile && Array.isArray(profile.interests) && profile.interests.length > 0),
    skills: Boolean(profile && Array.isArray(profile.skills) && profile.skills.length > 0),
    assessment: Boolean(result),
  };
  // Aptitude and personality both come from the assessment, so it counts twice.
  const count =
    (readiness.marks ? 1 : 0) +
    (readiness.interests ? 1 : 0) +
    (readiness.skills ? 1 : 0) +
    (readiness.assessment ? 2 : 0);
  return { ...readiness, count, confidence: count >= 5 ? 'High' : count >= 3 ? 'Medium' : 'Low' };
};

// Pure function: scores every career for the given profile and assessment result.
// Returns { recommendations, readiness, confidence, canRecommend, missing }.
export const computeRecommendations = (profile, result, careers, courses) => {
  const safeProfile = profile || {};
  const context = {
    marks: getEnteredMarks(safeProfile.marks),
    result: result || null,
    interests: Array.isArray(safeProfile.interests) ? safeProfile.interests : [],
    skills: Array.isArray(safeProfile.skills) ? safeProfile.skills : [],
  };
  const readiness = getReadiness(safeProfile, result);

  const missing = [];
  if (!readiness.marks) missing.push('academic marks');
  if (!readiness.interests) missing.push('interests');
  if (!readiness.skills) missing.push('skills');
  if (!readiness.assessment) missing.push('the aptitude and personality assessment');

  const recommendations = (careers || []).map((career) => {
    const rawBreakdown = {
      academic: scoreAcademic(career, context.marks),
      aptitude: scoreAptitude(career, context.result),
      personality: scorePersonality(career, context.result),
      interests: scoreOverlap(career.interests, context.interests),
      skills: scoreOverlap(career.requiredSkills, context.skills),
    };
    // Whole numbers for display (null stays null = "no data").
    const breakdown = {};
    Object.keys(rawBreakdown).forEach((key) => {
      breakdown[key] = rawBreakdown[key] === null ? null : Math.round(rawBreakdown[key]);
    });

    const details = buildExplanation(career, context, breakdown);

    return {
      careerId: career.id,
      title: career.title,
      category: career.category,
      description: career.description,
      requiredSkillIds: career.requiredSkills || [],
      requiredSkills: (career.requiredSkills || []).map(getSkillLabel),
      courses: getCareerCourses(career, courses),
      suitability: combineScores(rawBreakdown),
      breakdown,
      ...details,
    };
  });

  recommendations.sort((a, b) => b.suitability - a.suitability || a.title.localeCompare(b.title));
  recommendations.forEach((item, index) => {
    item.rank = index + 1;
  });

  return {
    recommendations,
    readiness,
    confidence: readiness.confidence,
    canRecommend: readiness.count > 0,
    missing,
  };
};

// Convenience wrapper used by the pages: reads everything from localStorage
// for one student and returns the same object as computeRecommendations().
export const getRecommendationsForStudent = (studentId) => {
  const profile = getProfile(studentId);
  const result = getLatestResult(studentId);
  return { ...computeRecommendations(profile, result, getCareers(), getCourses()), result };
};

// ---------- 6. Helpers for dashboards and result pages ----------

// A 5-item checklist for the student dashboard progress bar.
// Returns { items: [{ key, label, done }], completed, total, percent }.
export const getProfileCompleteness = (profile, result) => {
  const safeProfile = profile || {};
  const marks = getEnteredMarks(safeProfile.marks);
  const items = [
    {
      key: 'personal',
      label: 'Personal details',
      done: Boolean(safeProfile.dateOfBirth && safeProfile.institution && safeProfile.educationLevel),
    },
    { key: 'marks', label: 'Academic marks (at least 3 subjects)', done: Object.keys(marks).length >= 3 },
    {
      key: 'interests',
      label: 'Interests',
      done: Array.isArray(safeProfile.interests) && safeProfile.interests.length > 0,
    },
    {
      key: 'skills',
      label: 'Skills',
      done: Array.isArray(safeProfile.skills) && safeProfile.skills.length > 0,
    },
    { key: 'assessment', label: 'Aptitude & personality assessment', done: Boolean(result) },
  ];
  const completed = items.filter((item) => item.done).length;
  return { items, completed, total: items.length, percent: Math.round((completed / items.length) * 100) };
};

// The highest scores in an object such as { logical: 75, numerical: 50 }.
// Returns [{ id, score }, ...] sorted from highest to lowest.
export const getTopEntries = (scores, count = 2) =>
  Object.entries(scores || {})
    .map(([id, score]) => ({ id, score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count);

// Label and Badge variant for a suitability percentage.
export const getSuitabilityInfo = (percent) => {
  if (percent >= 80) return { label: 'Excellent match', variant: 'success' };
  if (percent >= 65) return { label: 'Strong match', variant: 'primary' };
  if (percent >= 50) return { label: 'Moderate match', variant: 'warning' };
  return { label: 'Developing match', variant: 'neutral' };
};

// Label and Badge variant for an aptitude or personality score.
export const getScoreLevel = (score) => {
  if (score >= 75) return { label: 'Strong', variant: 'success' };
  if (score >= 50) return { label: 'Moderate', variant: 'warning' };
  return { label: 'Developing', variant: 'neutral' };
};

// Re-export so pages can list subjects without importing careers.js as well.
export { SUBJECTS };