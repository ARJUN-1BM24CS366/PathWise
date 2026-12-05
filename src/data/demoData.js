// src/data/demoData.js
// ---------------------------------------------------------------------------
// Seed (first-run) data for PathWise. storage.js copies these arrays into
// localStorage the first time the app runs; after that the app reads and
// writes localStorage only.
//
// DEMO ONLY: passwords are stored in plain text because this is a frontend-only
// demonstration. Real systems must never store passwords like this.
//
// Dates are generated relative to "today" so the demo data never looks stale.
// Ids used here match the ids in careers.js (subjects, interests, skills,
// careers, courses).
// ---------------------------------------------------------------------------

// ---------- Date helpers (used only to build the seed data) ----------

const pad = (n) => String(n).padStart(2, '0');

// 'YYYY-MM-DD' for today + offset days (negative = past).
const dateFromNow = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Full ISO timestamp for today + offset days at a given hour.
const timeFromNow = (offsetDays, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

// ---------- Login hints shown on the Login page ----------

export const DEMO_CREDENTIALS = [
  { role: 'student', label: 'Student', email: 'student@gmail.com', password: 'student123' },
  { role: 'counsellor', label: 'Counsellor', email: 'counsellor@gmail.com', password: 'counsellor123' },
  { role: 'admin', label: 'Administrator', email: 'admin@gmail.com', password: 'admin123' },
];

// ---------- Option lists used by forms ----------

export const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'];

export const EDUCATION_LEVELS = [
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'Diploma',
  'Undergraduate',
  'Postgraduate',
];

export const COUNSELLING_MODES = ['Online', 'In person'];

export const TIME_SLOTS = [
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
];

// ---------- Users (Admin, Counsellors, Students) ----------
// role: 'student' | 'counsellor' | 'admin'
// status: 'active' | 'inactive' (the Admin can deactivate accounts)
// Counsellors carry their professional details directly on the user record.

export const DEMO_USERS = [
  {
    id: 'admin-1',
    name: 'Admin User',
    email: 'admin@gmail.com',
    password: 'admin123',
    role: 'admin',
    phone: '9000000001',
    status: 'active',
    createdAt: timeFromNow(-120),
  },
  {
    id: 'couns-1',
    name: 'Dr. Meera Iyer',
    email: 'counsellor@gmail.com',
    password: 'counsellor123',
    role: 'counsellor',
    phone: '9000000002',
    status: 'active',
    specialization: 'Engineering & Technology Careers',
    qualification: 'Ph.D. in Educational Psychology',
    experienceYears: 12,
    bio: 'Helps school and college students choose engineering and technology paths by combining aptitude results with their real interests.',
    availableDays: ['Monday', 'Wednesday', 'Friday'],
    createdAt: timeFromNow(-110),
  },
  {
    id: 'couns-2',
    name: 'Mr. Karan Malhotra',
    email: 'karan@gmail.com',
    password: 'counsellor123',
    role: 'counsellor',
    phone: '9000000003',
    status: 'active',
    specialization: 'Business, Creative & Education Careers',
    qualification: 'M.A. in Counselling Psychology',
    experienceYears: 8,
    bio: 'Guides students toward business, design, marketing and teaching careers, with a focus on building confidence and clear goals.',
    availableDays: ['Tuesday', 'Thursday', 'Saturday'],
    createdAt: timeFromNow(-100),
  },
  {
    id: 'stud-1',
    name: 'Aarav Sharma',
    email: 'student@gmail.com',
    password: 'student123',
    role: 'student',
    phone: '9000000011',
    status: 'active',
    createdAt: timeFromNow(-60),
  },
  {
    id: 'stud-2',
    name: 'Priya Nair',
    email: 'priya@gmail.com',
    password: 'student123',
    role: 'student',
    phone: '9000000012',
    status: 'active',
    createdAt: timeFromNow(-45),
  },
  {
    id: 'stud-3',
    name: 'Rohan Mehta',
    email: 'rohan@gmail.com',
    password: 'student123',
    role: 'student',
    phone: '9000000013',
    status: 'active',
    createdAt: timeFromNow(-30),
  },
];

// ---------- Student profiles (one per student, linked by studentId) ----------
// marks: 0-100 per subject id (see SUBJECTS in careers.js)
// interests / skills: arrays of ids from INTERESTS / SKILLS in careers.js

export const STUDENT_PROFILES = [
  {
    studentId: 'stud-1',
    phone: '9000000011',
    dateOfBirth: '2006-03-14',
    gender: 'Male',
    institution: 'Greenfield Senior Secondary School',
    educationLevel: 'Class 12',
    city: 'Bengaluru',
    about: 'Enjoys building small programs and solving puzzles. Curious about how software systems are kept secure.',
    careerGoal: '',
    marks: {
      mathematics: 88,
      physics: 82,
      chemistry: 76,
      computerScience: 92,
      english: 80,
      socialScience: 70,
    },
    interests: ['technology', 'data', 'security'],
    skills: ['programming', 'problemSolving', 'criticalThinking', 'networking'],
    updatedAt: timeFromNow(-20),
  },
  {
    studentId: 'stud-2',
    phone: '9000000012',
    dateOfBirth: '2006-08-02',
    gender: 'Female',
    institution: 'St. Anne\'s Higher Secondary School',
    educationLevel: 'Class 12',
    city: 'Kochi',
    about: 'Loves writing, sketching and social media storytelling. Wants a creative career with real impact.',
    careerGoal: '',
    marks: {
      mathematics: 72,
      physics: 65,
      chemistry: 70,
      computerScience: 60,
      english: 91,
      socialScience: 85,
    },
    interests: ['design', 'marketing', 'teaching'],
    skills: ['communication', 'creativity', 'contentCreation', 'presentation'],
    updatedAt: timeFromNow(-15),
  },
  {
    studentId: 'stud-3',
    phone: '9000000013',
    dateOfBirth: '2005-11-21',
    gender: 'Male',
    institution: 'Sunrise Junior College',
    educationLevel: 'Class 12',
    city: 'Pune',
    about: 'Likes taking things apart to see how they work. Interested in machines and large structures.',
    careerGoal: '',
    marks: {
      mathematics: 78,
      physics: 85,
      chemistry: 74,
      computerScience: 68,
      english: 65,
      socialScience: 60,
    },
    interests: ['machines', 'construction'],
    skills: ['technicalDrawing', 'teamwork'],
    updatedAt: timeFromNow(-10),
  },
];

// ---------- Assessment results ----------
// Only Priya has completed the assessment, so the demo student (Aarav) can
// take it from scratch during testing.
// aptitudeScores    : 0-100 per aptitude dimension id
// personalityScores : 0-100 per personality trait id

export const ASSESSMENT_RESULTS = [
  {
    id: 'res-1',
    studentId: 'stud-2',
    completedAt: timeFromNow(-12),
    aptitudeScores: { logical: 75, numerical: 50, verbal: 100, spatial: 50 },
    personalityScores: { analytical: 67, creative: 83, social: 75, leadership: 50, organised: 58 },
  },
];

// ---------- Appointments ----------
// status is one of: Requested, Pending, Approved, Rejected, Scheduled,
// In Progress, Completed, Cancelled (the transition rules live in
// services/appointments.js).
// history records every status change: { status, at, by }.

export const APPOINTMENTS = [
  {
    id: 'apt-1',
    studentId: 'stud-1',
    counsellorId: 'couns-1',
    date: dateFromNow(-14),
    timeSlot: '11:00 AM',
    mode: 'Online',
    topic: 'Choosing between Software Development and Cybersecurity',
    message: 'I enjoy both coding and security topics and cannot decide which direction to prepare for.',
    status: 'Completed',
    counsellorRemark: 'Approved. Please bring your latest marks to the session.',
    createdAt: timeFromNow(-18),
    history: [
      { status: 'Requested', at: timeFromNow(-18), by: 'Student' },
      { status: 'Pending', at: timeFromNow(-18, 12), by: 'Counsellor' },
      { status: 'Approved', at: timeFromNow(-17), by: 'Counsellor' },
      { status: 'Scheduled', at: timeFromNow(-17, 11), by: 'Counsellor' },
      { status: 'In Progress', at: timeFromNow(-14, 11), by: 'Counsellor' },
      { status: 'Completed', at: timeFromNow(-14, 12), by: 'Counsellor' },
    ],
  },
  {
    id: 'apt-2',
    studentId: 'stud-1',
    counsellorId: 'couns-1',
    date: dateFromNow(5),
    timeSlot: '03:00 PM',
    mode: 'Online',
    topic: 'Planning projects and preparation for a B.Tech in Computer Science',
    message: 'I would like help creating a preparation plan for the next six months.',
    status: 'Pending',
    counsellorRemark: '',
    createdAt: timeFromNow(-1),
    history: [
      { status: 'Requested', at: timeFromNow(-1), by: 'Student' },
      { status: 'Pending', at: timeFromNow(0, 9), by: 'Counsellor' },
    ],
  },
  {
    id: 'apt-3',
    studentId: 'stud-2',
    counsellorId: 'couns-2',
    date: dateFromNow(2),
    timeSlot: '10:00 AM',
    mode: 'In person',
    topic: 'Exploring UI/UX design as a career',
    message: 'My assessment suggests design careers. I want to know what the course options are.',
    status: 'Scheduled',
    counsellorRemark: 'Approved. See you at the counselling centre.',
    createdAt: timeFromNow(-5),
    history: [
      { status: 'Requested', at: timeFromNow(-5), by: 'Student' },
      { status: 'Pending', at: timeFromNow(-4), by: 'Counsellor' },
      { status: 'Approved', at: timeFromNow(-3), by: 'Counsellor' },
      { status: 'Scheduled', at: timeFromNow(-3, 11), by: 'Counsellor' },
    ],
  },
  {
    id: 'apt-4',
    studentId: 'stud-3',
    counsellorId: 'couns-1',
    date: dateFromNow(7),
    timeSlot: '02:00 PM',
    mode: 'Online',
    topic: 'Which engineering branch suits me?',
    message: 'I like machines and construction but I am not sure between mechanical and civil.',
    status: 'Requested',
    counsellorRemark: '',
    createdAt: timeFromNow(0, 8),
    history: [{ status: 'Requested', at: timeFromNow(0, 8), by: 'Student' }],
  },
  {
    id: 'apt-5',
    studentId: 'stud-2',
    counsellorId: 'couns-1',
    date: dateFromNow(-3),
    timeSlot: '12:00 PM',
    mode: 'Online',
    topic: 'General career discussion',
    message: 'I would like an overview of career options after Class 12.',
    status: 'Rejected',
    counsellorRemark: 'Not available at this time. Please book a slot with another counsellor or choose a different day.',
    createdAt: timeFromNow(-6),
    history: [
      { status: 'Requested', at: timeFromNow(-6), by: 'Student' },
      { status: 'Pending', at: timeFromNow(-5), by: 'Counsellor' },
      { status: 'Rejected', at: timeFromNow(-5, 15), by: 'Counsellor' },
    ],
  },
  {
    id: 'apt-6',
    studentId: 'stud-3',
    counsellorId: 'couns-2',
    date: dateFromNow(-2),
    timeSlot: '04:00 PM',
    mode: 'Online',
    topic: 'Entrepreneurship options after school',
    message: 'I want to know how to start a small business while studying.',
    status: 'Cancelled',
    counsellorRemark: '',
    createdAt: timeFromNow(-8),
    history: [
      { status: 'Requested', at: timeFromNow(-8), by: 'Student' },
      { status: 'Pending', at: timeFromNow(-7), by: 'Counsellor' },
      { status: 'Approved', at: timeFromNow(-7, 14), by: 'Counsellor' },
      { status: 'Cancelled', at: timeFromNow(-4), by: 'Student' },
    ],
  },
];

// ---------- Counselling sessions ----------
// A session is created when an appointment moves to "In Progress".
// Seeded: the completed session for apt-1.

export const COUNSELLING_SESSIONS = [
  {
    id: 'ses-1',
    appointmentId: 'apt-1',
    studentId: 'stud-1',
    counsellorId: 'couns-1',
    startedAt: timeFromNow(-14, 11),
    endedAt: timeFromNow(-14, 12),
    status: 'Completed',
    summary: 'Compared software development and cybersecurity paths. Agreed that Aarav should build two small projects and try an introductory security course before choosing a specialisation.',
  },
];

// ---------- Counselling notes ----------
// visibleToStudent: true  -> shown in the student's counselling history
//                   false -> private note, visible only to counsellors

export const COUNSELLING_NOTES = [
  {
    id: 'note-1',
    sessionId: 'ses-1',
    studentId: 'stud-1',
    counsellorId: 'couns-1',
    content: 'Strong in programming and logical reasoning. Next steps: build a small web project, practise on a coding platform, and revisit the cybersecurity option after one introductory course.',
    visibleToStudent: true,
    createdAt: timeFromNow(-14, 12),
  },
  {
    id: 'note-2',
    sessionId: 'ses-1',
    studentId: 'stud-1',
    counsellorId: 'couns-1',
    content: 'Student seems slightly anxious about competitive exams. Check in again next session.',
    visibleToStudent: false,
    createdAt: timeFromNow(-14, 12),
  },
];

// ---------- Notifications ----------
// type: 'info' | 'success' | 'warning'

export const NOTIFICATIONS = [
  {
    id: 'notif-1',
    userId: 'stud-1',
    type: 'success',
    message: 'Your counselling session with Dr. Meera Iyer was completed. View your notes in Counselling History.',
    read: false,
    createdAt: timeFromNow(-14, 12),
  },
  {
    id: 'notif-2',
    userId: 'stud-1',
    type: 'info',
    message: 'Your new appointment request is under review by Dr. Meera Iyer.',
    read: false,
    createdAt: timeFromNow(0, 9),
  },
  {
    id: 'notif-3',
    userId: 'couns-1',
    type: 'info',
    message: 'New appointment request from Rohan Mehta: Which engineering branch suits me?',
    read: false,
    createdAt: timeFromNow(0, 8),
  },
  {
    id: 'notif-4',
    userId: 'stud-2',
    type: 'success',
    message: 'Your appointment with Mr. Karan Malhotra is scheduled. Please arrive 10 minutes early.',
    read: false,
    createdAt: timeFromNow(-3, 11),
  },
];

// ---------- Career preparation progress ----------
// Every student ticks off the same milestones for their chosen career.
// PROGRESS stores one record per student: { studentId, careerId, completedMilestones }.

export const PREPARATION_MILESTONES = [
  { id: 'research-career', label: 'Research the career and what the daily work looks like' },
  { id: 'shortlist-courses', label: 'Shortlist suitable courses and colleges' },
  { id: 'build-skills', label: 'Start building the core skills through online courses' },
  { id: 'mini-project', label: 'Complete a hands-on mini project' },
  { id: 'certification', label: 'Earn a relevant certification' },
  { id: 'mentor-talk', label: 'Talk to a professional or mentor in the field' },
  { id: 'experience', label: 'Gain an internship, volunteering or work experience' },
  { id: 'portfolio', label: 'Prepare your resume, portfolio and applications' },
];

export const PROGRESS = [
  {
    studentId: 'stud-1',
    careerId: 'software-developer',
    completedMilestones: ['research-career', 'shortlist-courses'],
  },
];

// ---------- Colleges ----------
// The information is indicative and meant for exploration only; students
// should confirm courses and admission details on each official website.
// courseIds match the ids in COURSES (careers.js).

export const COLLEGES = [
  {
    id: 'col-iitb',
    name: 'Indian Institute of Technology Bombay',
    city: 'Mumbai',
    state: 'Maharashtra',
    type: 'Government',
    entranceExam: 'JEE Advanced',
    courseIds: ['btech-cse', 'btech-mech', 'btech-civil', 'btech-ece', 'msc-physics', 'bdes'],
    description: 'A leading national institute known for engineering, science and design programmes.',
  },
  {
    id: 'col-nitt',
    name: 'National Institute of Technology Tiruchirappalli',
    city: 'Tiruchirappalli',
    state: 'Tamil Nadu',
    type: 'Government',
    entranceExam: 'JEE Main',
    courseIds: ['btech-cse', 'btech-mech', 'btech-civil', 'btech-ece', 'msc-physics'],
    description: 'A well-regarded national institute with strong core engineering departments.',
  },
  {
    id: 'col-bits',
    name: 'BITS Pilani',
    city: 'Pilani',
    state: 'Rajasthan',
    type: 'Private',
    entranceExam: 'BITSAT',
    courseIds: ['btech-cse', 'btech-mech', 'btech-civil', 'btech-ece', 'msc-physics'],
    description: 'A private deemed university known for engineering, sciences and its practice-oriented learning.',
  },
  {
    id: 'col-manipal',
    name: 'Manipal Institute of Technology',
    city: 'Manipal',
    state: 'Karnataka',
    type: 'Private',
    entranceExam: 'MET / JEE Main',
    courseIds: ['btech-cse', 'btech-mech', 'btech-civil', 'btech-ece'],
    description: 'A large private engineering college with many branches and an active campus community.',
  },
  {
    id: 'col-christ',
    name: 'Christ University',
    city: 'Bengaluru',
    state: 'Karnataka',
    type: 'Private',
    entranceExam: 'Christ University Entrance Test',
    courseIds: ['bca', 'bba', 'mba', 'bed', 'bsc-physics'],
    description: 'A multidisciplinary deemed university offering computing, business, education and science programmes.',
  },
  {
    id: 'col-symbiosis',
    name: 'Symbiosis International University',
    city: 'Pune',
    state: 'Maharashtra',
    type: 'Private',
    entranceExam: 'SET',
    courseIds: ['bba', 'mba', 'bdes'],
    description: 'Known for management, design and liberal-arts programmes.',
  },
  {
    id: 'col-nid',
    name: 'National Institute of Design',
    city: 'Ahmedabad',
    state: 'Gujarat',
    type: 'Government',
    entranceExam: 'NID DAT',
    courseIds: ['bdes'],
    description: 'A premier design institute with strong programmes in product, communication and interaction design.',
  },
  {
    id: 'col-du',
    name: 'University of Delhi',
    city: 'New Delhi',
    state: 'Delhi',
    type: 'Government',
    entranceExam: 'CUET',
    courseIds: ['bsc-physics', 'msc-physics', 'bed', 'bba'],
    description: 'A large central university offering a wide range of science, commerce and education programmes through its colleges.',
  },
];