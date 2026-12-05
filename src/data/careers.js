// src/data/careers.js
// ---------------------------------------------------------------------------
// Static data used by the whole PathWise app:
//   1. Shared vocabulary (subjects, aptitude dimensions, personality traits,
//      interests, skills). Everything else refers to these ids.
//   2. COURSES  - catalogue of courses/certifications.
//   3. CAREERS  - the 12 careers with the weights the recommendation engine uses.
//
// This is the SEED data. storage.js copies it into localStorage on first run,
// so the Admin can edit careers/courses later without touching this file.
// ---------------------------------------------------------------------------

// ---------- 1. Shared vocabulary ----------

// Academic subjects a student enters marks (0-100) for.
export const SUBJECTS = [
  { id: 'mathematics', label: 'Mathematics' },
  { id: 'physics', label: 'Physics' },
  { id: 'chemistry', label: 'Chemistry' },
  { id: 'computerScience', label: 'Computer Science' },
  { id: 'english', label: 'English' },
  { id: 'socialScience', label: 'Social Science / Commerce' },
];

// Dimensions measured by the aptitude assessment.
export const APTITUDE_DIMENSIONS = [
  { id: 'logical', label: 'Logical Reasoning', description: 'Spotting patterns and reasoning step by step.' },
  { id: 'numerical', label: 'Numerical Ability', description: 'Working comfortably with numbers and data.' },
  { id: 'verbal', label: 'Verbal Ability', description: 'Understanding and expressing ideas in words.' },
  { id: 'spatial', label: 'Spatial Ability', description: 'Visualising shapes, layouts and structures.' },
];

// Traits measured by the personality assessment.
export const PERSONALITY_TRAITS = [
  { id: 'analytical', label: 'Analytical', description: 'Prefers facts, logic and careful analysis.' },
  { id: 'creative', label: 'Creative', description: 'Enjoys new ideas, design and self-expression.' },
  { id: 'social', label: 'Social', description: 'Energised by working with and helping people.' },
  { id: 'leadership', label: 'Leadership', description: 'Likes taking charge and driving decisions.' },
  { id: 'organised', label: 'Organised', description: 'Systematic, detail-oriented and dependable.' },
];

// Interests a student can pick on their profile.
export const INTERESTS = [
  { id: 'technology', label: 'Technology & Software' },
  { id: 'data', label: 'Data & Analytics' },
  { id: 'security', label: 'Cybersecurity' },
  { id: 'machines', label: 'Machines & Mechanics' },
  { id: 'construction', label: 'Construction & Infrastructure' },
  { id: 'electronics', label: 'Electronics & Circuits' },
  { id: 'business', label: 'Business & Finance' },
  { id: 'startups', label: 'Startups & Innovation' },
  { id: 'marketing', label: 'Marketing & Social Media' },
  { id: 'design', label: 'Art & Design' },
  { id: 'research', label: 'Scientific Research' },
  { id: 'teaching', label: 'Teaching & Mentoring' },
];

// Skills a student can pick on their profile.
export const SKILLS = [
  { id: 'programming', label: 'Programming' },
  { id: 'problemSolving', label: 'Problem Solving' },
  { id: 'criticalThinking', label: 'Critical Thinking' },
  { id: 'teamwork', label: 'Teamwork' },
  { id: 'statistics', label: 'Statistics & Data Analysis' },
  { id: 'networking', label: 'Networking & Security Basics' },
  { id: 'technicalDrawing', label: 'Technical Drawing / CAD' },
  { id: 'circuitDesign', label: 'Electronics & Circuit Design' },
  { id: 'communication', label: 'Communication' },
  { id: 'presentation', label: 'Presentation & Public Speaking' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'financeBasics', label: 'Financial Awareness' },
  { id: 'creativity', label: 'Creativity' },
  { id: 'contentCreation', label: 'Content Creation' },
  { id: 'designTools', label: 'Design Tools (Figma, Photoshop)' },
  { id: 'empathy', label: 'Empathy & Listening' },
  { id: 'researchMethods', label: 'Research Methods' },
];

// Small helpers to turn an id into a readable label.
const labelFrom = (list, id) => {
  const found = list.find((item) => item.id === id);
  return found ? found.label : id;
};
export const getSubjectLabel = (id) => labelFrom(SUBJECTS, id);
export const getAptitudeLabel = (id) => labelFrom(APTITUDE_DIMENSIONS, id);
export const getTraitLabel = (id) => labelFrom(PERSONALITY_TRAITS, id);
export const getInterestLabel = (id) => labelFrom(INTERESTS, id);
export const getSkillLabel = (id) => labelFrom(SKILLS, id);

// ---------- 2. Courses ----------

export const COURSES = [
  { id: 'btech-cse', name: 'B.Tech Computer Science & Engineering', level: 'Undergraduate', duration: '4 years', description: 'Core computer science: programming, algorithms, operating systems, databases and software engineering.' },
  { id: 'bca', name: 'BCA (Bachelor of Computer Applications)', level: 'Undergraduate', duration: '3 years', description: 'Application-focused computing degree covering programming, web development and databases.' },
  { id: 'fullstack-cert', name: 'Full Stack Web Development Certification', level: 'Certification', duration: '6 months', description: 'Hands-on training in HTML, CSS, JavaScript, React and server-side development.' },
  { id: 'bsc-ds', name: 'B.Sc Data Science', level: 'Undergraduate', duration: '3 years', description: 'Statistics, programming and machine learning foundations for working with data.' },
  { id: 'msc-ds', name: 'M.Sc Data Science', level: 'Postgraduate', duration: '2 years', description: 'Advanced machine learning, big data and applied analytics.' },
  { id: 'btech-cyber', name: 'B.Tech Cyber Security', level: 'Undergraduate', duration: '4 years', description: 'Network security, cryptography, ethical hacking and digital forensics.' },
  { id: 'ceh', name: 'Certified Ethical Hacker (CEH)', level: 'Certification', duration: '3 months', description: 'Industry certification in penetration testing and defensive security techniques.' },
  { id: 'btech-mech', name: 'B.Tech Mechanical Engineering', level: 'Undergraduate', duration: '4 years', description: 'Thermodynamics, machine design, manufacturing and materials.' },
  { id: 'btech-civil', name: 'B.Tech Civil Engineering', level: 'Undergraduate', duration: '4 years', description: 'Structural design, surveying, construction management and transportation engineering.' },
  { id: 'cad-cert', name: 'CAD and Product Design Certification', level: 'Certification', duration: '3 months', description: 'AutoCAD and 3D modelling skills for mechanical and civil design work.' },
  { id: 'btech-ece', name: 'B.Tech Electronics & Communication Engineering', level: 'Undergraduate', duration: '4 years', description: 'Analog and digital circuits, signals, embedded systems and communication networks.' },
  { id: 'iot-cert', name: 'Embedded Systems & IoT Certification', level: 'Certification', duration: '4 months', description: 'Microcontrollers, sensors and building connected devices.' },
  { id: 'bba', name: 'BBA (Bachelor of Business Administration)', level: 'Undergraduate', duration: '3 years', description: 'Management, marketing, finance and organisational behaviour fundamentals.' },
  { id: 'mba', name: 'MBA (Master of Business Administration)', level: 'Postgraduate', duration: '2 years', description: 'Advanced management training with specialisations such as analytics, marketing and finance.' },
  { id: 'ba-cert', name: 'Business Analytics Certification', level: 'Certification', duration: '4 months', description: 'Excel, SQL and dashboards for turning business data into decisions.' },
  { id: 'edp', name: 'Entrepreneurship Development Program', level: 'Certification', duration: '3 months', description: 'Business planning, funding basics and launching a startup.' },
  { id: 'dm-cert', name: 'Digital Marketing Certification', level: 'Certification', duration: '4 months', description: 'SEO, social media marketing, content strategy and campaign analytics.' },
  { id: 'bdes', name: 'Bachelor of Design (B.Des)', level: 'Undergraduate', duration: '4 years', description: 'Design thinking, visual communication, interaction design and prototyping.' },
  { id: 'ux-cert', name: 'UX Design Certification', level: 'Certification', duration: '4 months', description: 'User research, wireframing, prototyping and usability testing.' },
  { id: 'bsc-physics', name: 'B.Sc Physics', level: 'Undergraduate', duration: '3 years', description: 'Mechanics, electromagnetism, quantum physics and laboratory methods.' },
  { id: 'msc-physics', name: 'M.Sc Physics', level: 'Postgraduate', duration: '2 years', description: 'Advanced physics with a research project, a common route to a PhD.' },
  { id: 'bed', name: 'B.Ed (Bachelor of Education)', level: 'Undergraduate', duration: '2 years', description: 'Teaching methods, child psychology and classroom management.' },
  { id: 'tet', name: 'TET Preparation Programme', level: 'Certification', duration: '3 months', description: 'Preparation for the Teacher Eligibility Test required for school teaching.' },
  { id: 'comm-cert', name: 'Communication & Public Speaking Certification', level: 'Certification', duration: '2 months', description: 'Presentation, storytelling and confident speaking skills.' },
];

// Returns the full course objects for a career. Course ids that no longer
// exist (for example, deleted by the Admin) are skipped.
export const getCareerCourses = (career, courses = COURSES) =>
  (career.courseIds || [])
    .map((courseId) => courses.find((course) => course.id === courseId))
    .filter(Boolean);

// ---------- 3. Careers ----------
// subjectWeights / aptitudeWeights / personalityWeights say how important
// each item is for that career (they do not need to add up to exactly 1;
// the engine normalises them).
// interests / requiredSkills are lists of ids from INTERESTS / SKILLS.

export const CAREERS = [
  {
    id: 'software-developer',
    title: 'Software Developer',
    category: 'Technology',
    description: 'Designs, builds and maintains software such as web apps, mobile apps and backend systems by turning requirements into working code.',
    requiredSkills: ['programming', 'problemSolving', 'criticalThinking', 'teamwork'],
    interests: ['technology', 'data', 'startups'],
    subjectWeights: { mathematics: 0.3, physics: 0.2, computerScience: 0.4, english: 0.1 },
    aptitudeWeights: { logical: 0.45, numerical: 0.25, verbal: 0.1, spatial: 0.2 },
    personalityWeights: { analytical: 0.45, creative: 0.2, organised: 0.25, social: 0.1 },
    courseIds: ['btech-cse', 'bca', 'fullstack-cert'],
  },
  {
    id: 'data-scientist',
    title: 'Data Scientist',
    category: 'Technology',
    description: 'Collects and analyses large datasets, builds statistical and machine learning models, and turns the findings into insights that guide decisions.',
    requiredSkills: ['statistics', 'programming', 'problemSolving', 'criticalThinking'],
    interests: ['data', 'technology', 'research'],
    subjectWeights: { mathematics: 0.4, computerScience: 0.3, physics: 0.15, english: 0.15 },
    aptitudeWeights: { numerical: 0.4, logical: 0.4, verbal: 0.1, spatial: 0.1 },
    personalityWeights: { analytical: 0.55, organised: 0.25, creative: 0.1, social: 0.1 },
    courseIds: ['bsc-ds', 'msc-ds', 'btech-cse'],
  },
  {
    id: 'cybersecurity-analyst',
    title: 'Cybersecurity Analyst',
    category: 'Technology',
    description: 'Protects systems, networks and data from attacks by monitoring threats, finding vulnerabilities and responding to security incidents.',
    requiredSkills: ['networking', 'programming', 'problemSolving', 'criticalThinking'],
    interests: ['security', 'technology', 'research'],
    subjectWeights: { computerScience: 0.45, mathematics: 0.25, physics: 0.15, english: 0.15 },
    aptitudeWeights: { logical: 0.5, numerical: 0.2, verbal: 0.15, spatial: 0.15 },
    personalityWeights: { analytical: 0.45, organised: 0.35, creative: 0.1, leadership: 0.1 },
    courseIds: ['btech-cyber', 'ceh', 'btech-cse'],
  },
  {
    id: 'mechanical-engineer',
    title: 'Mechanical Engineer',
    category: 'Engineering',
    description: 'Designs, tests and improves machines, engines and mechanical systems used in manufacturing, automotive, energy and many other industries.',
    requiredSkills: ['technicalDrawing', 'problemSolving', 'teamwork', 'creativity'],
    interests: ['machines', 'electronics', 'technology'],
    subjectWeights: { physics: 0.35, mathematics: 0.35, chemistry: 0.15, computerScience: 0.05, english: 0.1 },
    aptitudeWeights: { spatial: 0.4, numerical: 0.3, logical: 0.25, verbal: 0.05 },
    personalityWeights: { analytical: 0.35, organised: 0.3, creative: 0.2, leadership: 0.15 },
    courseIds: ['btech-mech', 'cad-cert'],
  },
  {
    id: 'civil-engineer',
    title: 'Civil Engineer',
    category: 'Engineering',
    description: 'Plans, designs and supervises the construction of buildings, bridges, roads, water systems and other public infrastructure.',
    requiredSkills: ['technicalDrawing', 'teamwork', 'leadership', 'problemSolving'],
    interests: ['construction', 'machines', 'design'],
    subjectWeights: { physics: 0.35, mathematics: 0.3, chemistry: 0.15, english: 0.1, socialScience: 0.1 },
    aptitudeWeights: { spatial: 0.4, numerical: 0.3, logical: 0.25, verbal: 0.05 },
    personalityWeights: { organised: 0.35, leadership: 0.25, analytical: 0.25, social: 0.15 },
    courseIds: ['btech-civil', 'cad-cert'],
  },
  {
    id: 'electronics-engineer',
    title: 'Electronics Engineer',
    category: 'Engineering',
    description: 'Designs and develops electronic circuits, embedded systems and communication devices, from tiny sensors to large telecom equipment.',
    requiredSkills: ['circuitDesign', 'problemSolving', 'programming', 'criticalThinking'],
    interests: ['electronics', 'technology', 'research'],
    subjectWeights: { physics: 0.35, mathematics: 0.3, computerScience: 0.2, chemistry: 0.05, english: 0.1 },
    aptitudeWeights: { logical: 0.4, numerical: 0.3, spatial: 0.2, verbal: 0.1 },
    personalityWeights: { analytical: 0.45, organised: 0.3, creative: 0.15, social: 0.1 },
    courseIds: ['btech-ece', 'iot-cert'],
  },
  {
    id: 'business-analyst',
    title: 'Business Analyst',
    category: 'Business',
    description: 'Studies how a business operates, analyses data and processes, and recommends practical improvements to help the organisation reach its goals.',
    requiredSkills: ['communication', 'statistics', 'criticalThinking', 'presentation'],
    interests: ['business', 'data', 'startups'],
    subjectWeights: { mathematics: 0.3, english: 0.25, socialScience: 0.25, computerScience: 0.2 },
    aptitudeWeights: { numerical: 0.35, logical: 0.3, verbal: 0.3, spatial: 0.05 },
    personalityWeights: { analytical: 0.35, social: 0.25, organised: 0.25, leadership: 0.15 },
    courseIds: ['bba', 'mba', 'ba-cert'],
  },
  {
    id: 'entrepreneur',
    title: 'Entrepreneur',
    category: 'Business',
    description: 'Identifies a market need, builds a business around it, raises resources and leads a team to grow the venture.',
    requiredSkills: ['leadership', 'communication', 'financeBasics', 'creativity'],
    interests: ['startups', 'business', 'marketing'],
    subjectWeights: { socialScience: 0.35, english: 0.25, mathematics: 0.2, computerScience: 0.2 },
    aptitudeWeights: { verbal: 0.3, logical: 0.3, numerical: 0.25, spatial: 0.15 },
    personalityWeights: { leadership: 0.4, creative: 0.25, social: 0.25, organised: 0.1 },
    courseIds: ['edp', 'bba', 'mba', 'comm-cert'],
  },
  {
    id: 'digital-marketer',
    title: 'Digital Marketer',
    category: 'Business',
    description: 'Plans and runs online campaigns across search, social media and email, using content and analytics to grow audiences and sales.',
    requiredSkills: ['contentCreation', 'communication', 'creativity', 'statistics'],
    interests: ['marketing', 'design', 'business'],
    subjectWeights: { english: 0.4, socialScience: 0.3, mathematics: 0.15, computerScience: 0.15 },
    aptitudeWeights: { verbal: 0.45, logical: 0.2, spatial: 0.2, numerical: 0.15 },
    personalityWeights: { creative: 0.35, social: 0.35, analytical: 0.15, leadership: 0.15 },
    courseIds: ['dm-cert', 'bba', 'comm-cert'],
  },
  {
    id: 'ui-ux-designer',
    title: 'UI/UX Designer',
    category: 'Creative',
    description: 'Researches users and designs clear, attractive interfaces for apps and websites, from first sketches to tested prototypes.',
    requiredSkills: ['designTools', 'creativity', 'communication', 'empathy'],
    interests: ['design', 'technology', 'marketing'],
    subjectWeights: { english: 0.3, computerScience: 0.3, socialScience: 0.2, mathematics: 0.2 },
    aptitudeWeights: { spatial: 0.4, verbal: 0.25, logical: 0.25, numerical: 0.1 },
    personalityWeights: { creative: 0.5, social: 0.25, analytical: 0.15, organised: 0.1 },
    courseIds: ['bdes', 'ux-cert', 'bca'],
  },
  {
    id: 'research-scientist',
    title: 'Research Scientist',
    category: 'Science',
    description: 'Designs and runs experiments, analyses results and publishes new knowledge in fields such as physics, chemistry, materials or computing.',
    requiredSkills: ['researchMethods', 'criticalThinking', 'statistics', 'problemSolving'],
    interests: ['research', 'data', 'teaching'],
    subjectWeights: { mathematics: 0.3, physics: 0.25, chemistry: 0.25, english: 0.1, computerScience: 0.1 },
    aptitudeWeights: { logical: 0.4, numerical: 0.35, verbal: 0.15, spatial: 0.1 },
    personalityWeights: { analytical: 0.55, organised: 0.25, creative: 0.15, social: 0.05 },
    courseIds: ['bsc-physics', 'msc-physics', 'msc-ds'],
  },
  {
    id: 'teacher',
    title: 'Teacher',
    category: 'Education',
    description: 'Helps students learn by planning lessons, explaining ideas clearly, guiding classroom activities and supporting each learner’s growth.',
    requiredSkills: ['communication', 'presentation', 'empathy', 'leadership'],
    interests: ['teaching', 'research'],
    subjectWeights: { english: 0.35, socialScience: 0.25, mathematics: 0.25, computerScience: 0.15 },
    aptitudeWeights: { verbal: 0.45, logical: 0.25, numerical: 0.2, spatial: 0.1 },
    personalityWeights: { social: 0.45, organised: 0.25, leadership: 0.2, creative: 0.1 },
    courseIds: ['bed', 'tet', 'comm-cert'],
  },
];