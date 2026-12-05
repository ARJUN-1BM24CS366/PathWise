// src/data/questions.js
// ---------------------------------------------------------------------------
// Assessment content for PathWise.
//   APTITUDE_QUESTIONS     - multiple choice, one correct answer each
//   PERSONALITY_QUESTIONS  - statements answered on a 1-5 agreement scale
//   LIKERT_OPTIONS         - labels for the 1-5 scale
//
// The `dimension` / `trait` ids must match the ids in careers.js
// (APTITUDE_DIMENSIONS / PERSONALITY_TRAITS). The helpers at the bottom
// group questions by those ids and are used by the Assessment page.
//
// Scoring is done in services/recommendationEngine.js:
//   aptitude score  = correct answers / questions in dimension * 100
//   personality score = (average answer - 1) / 4 * 100
// ---------------------------------------------------------------------------

import { APTITUDE_DIMENSIONS, PERSONALITY_TRAITS } from './careers';

// ---------- Aptitude questions (4 per dimension = 16) ----------
// correctIndex is the 0-based position of the right option in `options`.

export const APTITUDE_QUESTIONS = [
  // ----- Logical reasoning -----
  {
    id: 'apt-log-1',
    dimension: 'logical',
    question: 'What comes next in the series: 2, 6, 12, 20, 30, ?',
    options: ['36', '40', '42', '44'],
    correctIndex: 2,
  },
  {
    id: 'apt-log-2',
    dimension: 'logical',
    question: 'All engineers are logical. All logical people are careful. Which statement must be true?',
    options: [
      'All careful people are engineers',
      'All engineers are careful',
      'Some careful people are not logical',
      'No engineer is careful',
    ],
    correctIndex: 1,
  },
  {
    id: 'apt-log-3',
    dimension: 'logical',
    question: 'Which one does not belong with the others: Square, Triangle, Circle, Cube?',
    options: ['Square', 'Triangle', 'Circle', 'Cube'],
    correctIndex: 3,
  },
  {
    id: 'apt-log-4',
    dimension: 'logical',
    question: 'What comes next in the letter pattern: A, C, F, J, O, ?',
    options: ['S', 'T', 'U', 'V'],
    correctIndex: 2,
  },

  // ----- Numerical ability -----
  {
    id: 'apt-num-1',
    dimension: 'numerical',
    question: 'What is 15% of 240?',
    options: ['32', '36', '38', '40'],
    correctIndex: 1,
  },
  {
    id: 'apt-num-2',
    dimension: 'numerical',
    question: 'A train travels at 60 km/h for 2.5 hours. How far does it go?',
    options: ['120 km', '150 km', '160 km', '180 km'],
    correctIndex: 1,
  },
  {
    id: 'apt-num-3',
    dimension: 'numerical',
    question: 'The ratio of boys to girls in a class is 3 : 2 and there are 40 students. How many girls are there?',
    options: ['12', '16', '18', '24'],
    correctIndex: 1,
  },
  {
    id: 'apt-num-4',
    dimension: 'numerical',
    question: 'A bag is marked at ₹1,250 and a 20% discount is given. What is the price after the discount?',
    options: ['₹950', '₹1,000', '₹1,050', '₹1,100'],
    correctIndex: 1,
  },

  // ----- Verbal ability -----
  {
    id: 'apt-ver-1',
    dimension: 'verbal',
    question: 'Choose the word closest in meaning to "meticulous".',
    options: ['Careless', 'Quick', 'Careful', 'Loud'],
    correctIndex: 2,
  },
  {
    id: 'apt-ver-2',
    dimension: 'verbal',
    question: 'Choose the word opposite in meaning to "scarce".',
    options: ['Rare', 'Abundant', 'Limited', 'Tiny'],
    correctIndex: 1,
  },
  {
    id: 'apt-ver-3',
    dimension: 'verbal',
    question: 'Doctor is to Hospital as Teacher is to ___',
    options: ['Student', 'Book', 'School', 'Chalk'],
    correctIndex: 2,
  },
  {
    id: 'apt-ver-4',
    dimension: 'verbal',
    question: 'Choose the correct word: "Each of the students ___ a laptop."',
    options: ['have', 'has', 'are having', 'were having'],
    correctIndex: 1,
  },

  // ----- Spatial ability -----
  {
    id: 'apt-spa-1',
    dimension: 'spatial',
    question: 'How many edges does a cube have?',
    options: ['6', '8', '12', '16'],
    correctIndex: 2,
  },
  {
    id: 'apt-spa-2',
    dimension: 'spatial',
    question: 'A flat cross-shaped pattern made of six equal squares is folded along its edges. Which solid does it form?',
    options: ['Pyramid', 'Cube', 'Cylinder', 'Cone'],
    correctIndex: 1,
  },
  {
    id: 'apt-spa-3',
    dimension: 'spatial',
    question: 'You are facing north. You turn right, then turn right again. Which direction are you facing now?',
    options: ['North', 'East', 'South', 'West'],
    correctIndex: 2,
  },
  {
    id: 'apt-spa-4',
    dimension: 'spatial',
    question: 'The letter "b" is held beside a vertical mirror, so you see its left-right reflection. Which letter appears?',
    options: ['b', 'd', 'p', 'q'],
    correctIndex: 1,
  },
];

// ---------- Personality questions (3 per trait = 15) ----------
// Every statement is worded so that a higher agreement means more of the trait.

export const PERSONALITY_QUESTIONS = [
  // ----- Analytical -----
  { id: 'per-ana-1', trait: 'analytical', statement: 'I like breaking a big problem into smaller logical steps.' },
  { id: 'per-ana-2', trait: 'analytical', statement: 'I prefer decisions backed by facts and data over gut feeling.' },
  { id: 'per-ana-3', trait: 'analytical', statement: 'I enjoy working out why something does or does not work.' },

  // ----- Creative -----
  { id: 'per-cre-1', trait: 'creative', statement: 'I enjoy coming up with new ideas and original ways of doing things.' },
  { id: 'per-cre-2', trait: 'creative', statement: 'I like drawing, designing, writing or making things.' },
  { id: 'per-cre-3', trait: 'creative', statement: 'I get bored with routine and like to experiment.' },

  // ----- Social -----
  { id: 'per-soc-1', trait: 'social', statement: 'I enjoy working in a team more than working alone.' },
  { id: 'per-soc-2', trait: 'social', statement: 'People often come to me to talk through their problems.' },
  { id: 'per-soc-3', trait: 'social', statement: 'I feel energised after spending time helping other people.' },

  // ----- Leadership -----
  { id: 'per-lea-1', trait: 'leadership', statement: 'I naturally take charge in group projects.' },
  { id: 'per-lea-2', trait: 'leadership', statement: 'I am comfortable making decisions and taking responsibility for them.' },
  { id: 'per-lea-3', trait: 'leadership', statement: 'I enjoy motivating others to reach a common goal.' },

  // ----- Organised -----
  { id: 'per-org-1', trait: 'organised', statement: 'I keep my work and schedule well planned.' },
  { id: 'per-org-2', trait: 'organised', statement: 'I pay close attention to small details.' },
  { id: 'per-org-3', trait: 'organised', statement: 'I usually finish my tasks before the deadline.' },
];

// Labels for the 1-5 agreement scale used by the personality questions.
export const LIKERT_OPTIONS = [
  { value: 1, label: 'Strongly Disagree' },
  { value: 2, label: 'Disagree' },
  { value: 3, label: 'Neutral' },
  { value: 4, label: 'Agree' },
  { value: 5, label: 'Strongly Agree' },
];

// ---------- Helpers ----------

// Groups aptitude questions by dimension id, in the order of APTITUDE_DIMENSIONS.
// Example result: [{ id: 'logical', label: 'Logical Reasoning', ..., questions: [...] }, ...]
export const getAptitudeQuestionsByDimension = () =>
  APTITUDE_DIMENSIONS.map((dimension) => ({
    ...dimension,
    questions: APTITUDE_QUESTIONS.filter((q) => q.dimension === dimension.id),
  }));

// Groups personality questions by trait id, in the order of PERSONALITY_TRAITS.
export const getPersonalityQuestionsByTrait = () =>
  PERSONALITY_TRAITS.map((trait) => ({
    ...trait,
    questions: PERSONALITY_QUESTIONS.filter((q) => q.trait === trait.id),
  }));

// Quick counts shown on the Assessment page ("16 questions", "15 statements").
export const ASSESSMENT_COUNTS = {
  aptitude: APTITUDE_QUESTIONS.length,
  personality: PERSONALITY_QUESTIONS.length,
  total: APTITUDE_QUESTIONS.length + PERSONALITY_QUESTIONS.length,
};