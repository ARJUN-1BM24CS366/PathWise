// src/data/resumeSkills.js
// ---------------------------------------------------------------------------
// Skills and keywords used by the resume skill match.
//
//   RESUME_SKILLS         - every skill a resume can show:
//                           { label, keywords, search }
//   CAREER_RESUME_SKILLS  - which skills each career looks for
//   BROAD_SKILLS          - fallback for careers without a detailed list
//                           (for example careers added by the Admin); built
//                           from the broad skills in data/careers.js
//   getResumeSkillsForCareer(career) - what the page and the analyzer use
//
// Rules for keywords (services/resumeAnalyzer.js depends on them):
//   - write them in lowercase
//   - they are matched as whole words or phrases, so "java" does not match
//     "javascript"; characters such as + # . / & may appear inside a keyword
//   - avoid words that appear in everyday sentences ("excel", "go", "sem"),
//     because they cause false matches; prefer specific phrases
//
// `search` is the text used on the YouTube, Udemy and Coursera search links.
// If it is left out, the skill's label is used.
// ---------------------------------------------------------------------------

import { getSkillLabel } from './careers';

const skill = (label, keywords, search) => ({ label, keywords, search: search || label });

// ---------- 1. Every skill a resume can show ----------

export const RESUME_SKILLS = {
  // ----- Software -----
  python: skill('Python', ['python', 'django', 'flask', 'fastapi'], 'Python programming'),
  javascript: skill('JavaScript', ['javascript', 'typescript', 'es6', 'node.js', 'nodejs', 'express.js', 'expressjs'], 'JavaScript'),
  react: skill('React', ['react', 'reactjs', 'react.js', 'next.js', 'nextjs', 'redux'], 'React JS'),
  htmlCss: skill('HTML & CSS', ['html', 'html5', 'css', 'css3', 'sass', 'tailwind', 'bootstrap'], 'HTML and CSS'),
  java: skill('Java', ['java', 'spring boot', 'spring framework', 'hibernate', 'jdbc'], 'Java programming'),
  cCpp: skill('C / C++', ['c++', 'cpp', 'c programming', 'c language', 'embedded c'], 'C and C++ programming'),
  git: skill('Git & GitHub', ['git', 'github', 'gitlab', 'bitbucket', 'version control'], 'Git and GitHub'),
  sql: skill('SQL & Databases', ['sql', 'mysql', 'postgresql', 'postgres', 'sqlite', 'sql server', 'mongodb', 'nosql', 'dbms', 'database management'], 'SQL'),
  restApis: skill('REST APIs', ['rest api', 'rest apis', 'restful', 'api development', 'graphql', 'web services', 'postman', 'api integration'], 'REST API development'),
  dataStructures: skill('Data Structures & Algorithms', ['data structures', 'algorithms', 'dsa', 'leetcode', 'competitive programming', 'codeforces', 'codechef', 'hackerrank'], 'Data structures and algorithms'),
  oop: skill('Object-Oriented Programming', ['object-oriented', 'object oriented', 'oop', 'design patterns', 'solid principles'], 'Object oriented programming'),
  testing: skill('Software Testing', ['unit testing', 'jest', 'pytest', 'junit', 'test-driven', 'tdd', 'automated testing', 'selenium', 'test cases', 'integration testing'], 'Software testing'),
  docker: skill('Docker & Containers', ['docker', 'kubernetes', 'k8s', 'containerization', 'containers'], 'Docker'),
  linux: skill('Linux & Shell', ['linux', 'ubuntu', 'bash', 'shell scripting', 'unix', 'command line', 'command-line'], 'Linux command line'),
  agile: skill('Agile & Scrum', ['agile', 'scrum', 'kanban', 'jira', 'sprint planning', 'sprints'], 'Agile and Scrum'),

  // ----- Data -----
  statistics: skill('Statistics', ['statistics', 'statistical analysis', 'hypothesis testing', 'regression', 'probability', 'a/b testing', 'statistical modelling', 'statistical modeling', 'anova'], 'Statistics for data science'),
  dataAnalysis: skill('Data Analysis', ['data analysis', 'pandas', 'numpy', 'data wrangling', 'data cleaning', 'exploratory data analysis', 'eda', 'data analytics', 'data processing'], 'Data analysis with Python'),
  dataViz: skill('Data Visualization', ['data visualization', 'data visualisation', 'tableau', 'power bi', 'powerbi', 'matplotlib', 'seaborn', 'plotly', 'dashboards', 'looker', 'google data studio'], 'Data visualization'),
  machineLearning: skill('Machine Learning', ['machine learning', 'scikit-learn', 'sklearn', 'supervised learning', 'unsupervised learning', 'random forest', 'xgboost', 'classification models', 'predictive modelling', 'predictive modeling'], 'Machine learning'),
  deepLearning: skill('Deep Learning', ['deep learning', 'tensorflow', 'pytorch', 'keras', 'neural network', 'neural networks', 'cnn', 'lstm', 'computer vision', 'nlp', 'natural language processing', 'transformers'], 'Deep learning'),
  bigData: skill('Big Data & ETL', ['big data', 'spark', 'pyspark', 'hadoop', 'kafka', 'etl', 'data pipeline', 'data pipelines', 'data warehouse', 'airflow'], 'Big data and ETL'),

  // ----- Cybersecurity -----
  networking: skill('Networking', ['networking', 'tcp/ip', 'dns', 'dhcp', 'firewall', 'firewalls', 'vpn', 'network security', 'ccna', 'cisco', 'wireshark', 'routing and switching', 'osi model'], 'Computer networking'),
  securityFundamentals: skill('Security Fundamentals', ['cybersecurity', 'cyber security', 'information security', 'infosec', 'cia triad', 'iso 27001', 'nist', 'security fundamentals', 'risk assessment', 'security awareness'], 'Cybersecurity fundamentals'),
  pentest: skill('Penetration Testing', ['penetration testing', 'pentest', 'pen testing', 'ethical hacking', 'kali linux', 'metasploit', 'burp suite', 'nmap', 'ctf', 'capture the flag', 'tryhackme', 'hack the box'], 'Ethical hacking'),
  cryptography: skill('Cryptography', ['cryptography', 'encryption', 'pki', 'ssl', 'tls', 'hashing', 'aes', 'rsa', 'digital signatures'], 'Cryptography'),
  siem: skill('SIEM & Incident Response', ['siem', 'splunk', 'security operations center', 'soc analyst', 'incident response', 'threat detection', 'intrusion detection', 'intrusion prevention', 'log analysis', 'threat hunting'], 'SOC analyst SIEM'),
  vulnerability: skill('Vulnerability Assessment', ['vulnerability assessment', 'vulnerability scanning', 'owasp', 'nessus', 'secure coding', 'vulnerability management', 'cve'], 'Vulnerability assessment'),
  forensics: skill('Digital Forensics & Malware Analysis', ['digital forensics', 'forensics', 'malware analysis', 'reverse engineering', 'ghidra', 'autopsy'], 'Digital forensics'),

  // ----- Mechanical -----
  cad: skill('CAD', ['cad', 'autocad', 'solidworks', 'catia', 'creo', 'fusion 360', 'autodesk inventor', 'nx cad', '3d modelling', '3d modeling'], 'CAD design'),
  fea: skill('Simulation (FEA / CFD)', ['fea', 'finite element', 'ansys', 'abaqus', 'cfd', 'computational fluid dynamics'], 'Finite element analysis ANSYS'),
  thermoFluids: skill('Thermodynamics & Fluid Mechanics', ['thermodynamics', 'heat transfer', 'fluid mechanics', 'hvac', 'thermal engineering', 'refrigeration', 'internal combustion'], 'Thermodynamics'),
  manufacturing: skill('Manufacturing Processes', ['manufacturing', 'cnc', 'machining', '3d printing', 'additive manufacturing', 'welding', 'lean manufacturing', 'six sigma', 'casting'], 'Manufacturing processes'),
  machineDesign: skill('Machine Design & GD&T', ['machine design', 'mechanical design', 'gd&t', 'gdt', 'tolerance analysis', 'design of machine elements', 'product design', 'dfm'], 'GD&T machine design'),
  materials: skill('Materials Science', ['materials science', 'material selection', 'metallurgy', 'material properties', 'composites', 'materials testing'], 'Materials science'),
  matlab: skill('MATLAB & Simulink', ['matlab', 'simulink'], 'MATLAB'),
  projectManagement: skill('Project Management', ['project management', 'project planning', 'pmp', 'ms project', 'microsoft project', 'primavera', 'gantt', 'project coordination'], 'Project management'),

  // ----- Civil -----
  bim: skill('Revit & BIM', ['revit', 'bim', 'building information modelling', 'building information modeling', 'navisworks', 'civil 3d', 'tekla'], 'Revit BIM'),
  structural: skill('Structural Analysis & Design', ['structural analysis', 'structural design', 'staad', 'staad.pro', 'etabs', 'sap2000', 'rcc design', 'steel design', 'reinforced concrete', 'load calculations'], 'Structural analysis STAAD Pro'),
  surveying: skill('Surveying & GIS', ['surveying', 'total station', 'gis', 'arcgis', 'qgis', 'land survey', 'gps', 'leveling', 'theodolite'], 'Surveying and GIS'),
  constructionMgmt: skill('Construction Management', ['construction management', 'site supervision', 'site engineer', 'quantity surveying', 'estimation and costing', 'boq', 'bill of quantities', 'site inspection', 'construction planning'], 'Construction management'),
  geotech: skill('Geotechnical Engineering', ['geotechnical', 'soil mechanics', 'foundation design', 'soil testing', 'soil investigation', 'geotechnics'], 'Geotechnical engineering'),
  concrete: skill('Concrete & Building Materials', ['concrete', 'rcc', 'concrete technology', 'building materials', 'cement', 'mix design'], 'Concrete technology'),
  buildingCodes: skill('Building Codes & Standards', ['building codes', 'is 456', 'is 800', 'is codes', 'codes and standards', 'national building code'], 'Building codes IS 456'),

  // ----- Electronics -----
  circuitDesign: skill('Circuit Design & Analysis', ['circuit design', 'analog circuits', 'digital circuits', 'circuit analysis', 'analog electronics', 'digital electronics', 'op-amp', 'power electronics', 'pcb', 'pcb design', 'altium', 'kicad'], 'Analog and digital circuit design'),
  simTools: skill('Circuit Simulation Tools', ['multisim', 'proteus', 'ltspice', 'pspice', 'tinkercad', 'orcad', 'cadence'], 'LTspice circuit simulation'),
  embedded: skill('Embedded Systems', ['embedded systems', 'embedded', 'microcontroller', 'microcontrollers', 'arduino', 'stm32', 'arm cortex', '8051', 'firmware', 'rtos', 'avr'], 'Embedded systems'),
  iot: skill('IoT', ['iot', 'internet of things', 'raspberry pi', 'esp32', 'esp8266', 'sensors', 'mqtt', 'smart home'], 'Internet of Things IoT'),
  hdl: skill('VHDL / Verilog & FPGA', ['vhdl', 'verilog', 'fpga', 'systemverilog', 'hdl', 'vivado', 'quartus', 'rtl design'], 'Verilog FPGA'),
  signals: skill('Signals & Communication Systems', ['signal processing', 'dsp', 'digital signal processing', 'communication systems', 'wireless communication', 'antenna', 'radio frequency', 'control systems', 'modulation', 'telecommunications'], 'Digital signal processing'),

  // ----- Business -----
  excel: skill('Excel', ['microsoft excel', 'ms excel', 'advanced excel', 'excel spreadsheets', 'pivot tables', 'pivot table', 'vlookup', 'excel formulas', 'spreadsheets'], 'Advanced Excel'),
  requirements: skill('Requirements Gathering', ['requirements gathering', 'requirement gathering', 'requirements analysis', 'requirement analysis', 'business requirements', 'brd', 'frd', 'user stories', 'stakeholder management', 'stakeholders', 'use cases'], 'Business analysis requirements gathering'),
  processModelling: skill('Process Modelling', ['process mapping', 'process improvement', 'bpmn', 'uml', 'workflow analysis', 'business process', 'business processes', 'flowcharts', 'process modelling', 'process modeling'], 'Business process modeling BPMN'),
  financialAnalysis: skill('Financial Analysis', ['financial analysis', 'financial modelling', 'financial modeling', 'budgeting', 'forecasting', 'cost benefit analysis', 'financial reporting', 'valuation', 'roi'], 'Financial modeling'),
  presentation: skill('Presentation Skills', ['presentation skills', 'presentations', 'public speaking', 'powerpoint', 'presented', 'toastmasters', 'debate', 'pitching'], 'Presentation skills'),
  marketResearch: skill('Market Research', ['market research', 'market analysis', 'competitor analysis', 'customer research', 'swot', 'industry analysis', 'surveys'], 'Market research'),

  // ----- Entrepreneurship -----
  businessPlanning: skill('Business Planning', ['business plan', 'business planning', 'business model', 'business model canvas', 'lean canvas', 'lean startup', 'startup strategy', 'go-to-market'], 'Business planning for startups'),
  fundraising: skill('Fundraising & Pitching', ['fundraising', 'pitch deck', 'investor', 'investors', 'venture capital', 'bootstrapping', 'seed funding', 'angel investors', 'pitch competition'], 'Startup fundraising'),
  sales: skill('Sales & Business Development', ['sales', 'business development', 'lead generation', 'customer acquisition', 'negotiation', 'client management', 'b2b', 'cold calling', 'crm'], 'Sales and business development'),
  founderExperience: skill('Founder / Leadership Experience', ['founded', 'co-founded', 'cofounder', 'co-founder', 'founder', 'led a team', 'team lead', 'team leader', 'managed a team', 'president', 'captain'], 'Entrepreneurship leadership'),
  productDev: skill('Product Development & MVP', ['product development', 'mvp', 'minimum viable product', 'product management', 'prototyping', 'customer discovery', 'product roadmap', 'product strategy'], 'Product management for startups'),
  accountingBasics: skill('Accounting & Unit Economics', ['accounting', 'financial statements', 'p&l', 'bookkeeping', 'unit economics', 'cash flow', 'tally', 'gst'], 'Accounting basics for entrepreneurs'),
  operations: skill('Operations & Supply Chain', ['operations management', 'supply chain', 'logistics', 'vendor management', 'inventory management', 'procurement'], 'Operations management'),

  // ----- Digital marketing -----
  seo: skill('SEO', ['seo', 'search engine optimization', 'search engine optimisation', 'keyword research', 'on-page seo', 'backlinks', 'google search console', 'ahrefs', 'semrush', 'link building'], 'SEO'),
  paidAds: skill('Paid Advertising', ['google ads', 'adwords', 'ppc', 'paid search', 'search engine marketing', 'facebook ads', 'meta ads', 'paid advertising', 'paid media', 'display advertising'], 'Google Ads'),
  socialMedia: skill('Social Media Marketing', ['social media', 'social media marketing', 'instagram', 'linkedin', 'community management', 'social media management', 'facebook', 'twitter', 'influencer marketing'], 'Social media marketing'),
  contentMarketing: skill('Content Marketing & Copywriting', ['content marketing', 'content writing', 'copywriting', 'blogging', 'content strategy', 'content creation', 'blog posts', 'storytelling', 'video editing'], 'Content marketing'),
  emailMarketing: skill('Email Marketing', ['email marketing', 'mailchimp', 'newsletter', 'email campaigns', 'hubspot', 'marketing automation', 'drip campaigns'], 'Email marketing'),
  webAnalytics: skill('Web Analytics', ['google analytics', 'ga4', 'web analytics', 'google tag manager', 'campaign analytics', 'kpi', 'kpis', 'conversion tracking', 'conversion rate'], 'Google Analytics 4'),
  canva: skill('Canva & Design Tools', ['canva', 'photoshop', 'adobe', 'illustrator', 'graphic design', 'adobe premiere', 'capcut'], 'Canva graphic design'),
  brandStrategy: skill('Branding & Marketing Strategy', ['branding', 'brand building', 'brand strategy', 'marketing strategy', 'marketing campaigns', 'campaign planning', 'market positioning'], 'Digital marketing strategy'),

  // ----- UI/UX design -----
  figma: skill('Figma & Design Tools', ['figma', 'sketch', 'adobe xd', 'invision', 'framer', 'zeplin', 'balsamiq'], 'Figma UI design'),
  userResearch: skill('User Research', ['user research', 'usability testing', 'user interviews', 'personas', 'user testing', 'empathy map', 'ux research', 'customer interviews'], 'UX research'),
  wireframing: skill('Wireframing & User Flows', ['wireframe', 'wireframes', 'wireframing', 'low fidelity', 'user flows', 'information architecture', 'sitemap', 'sitemaps', 'journey map', 'customer journey'], 'Wireframing and user flows'),
  prototyping: skill('Prototyping', ['prototype', 'prototypes', 'prototyping', 'interactive prototype', 'high fidelity', 'mockups', 'mockup', 'clickable prototype'], 'UX prototyping'),
  designSystems: skill('Design Systems', ['design system', 'design systems', 'style guide', 'component library', 'ui kit', 'atomic design', 'design tokens'], 'Design systems'),
  visualDesign: skill('Visual Design', ['visual design', 'typography', 'color theory', 'colour theory', 'ui design', 'graphic design', 'layout design', 'responsive design', 'photoshop', 'illustrator'], 'Visual design principles'),
  accessibility: skill('Accessibility', ['accessibility', 'wcag', 'inclusive design', 'a11y', 'screen reader', 'accessible design'], 'Web accessibility WCAG'),
  designThinking: skill('Design Thinking', ['design thinking', 'human-centered design', 'human centered design', 'user-centered design', 'user centered design', 'ux design', 'ui/ux'], 'Design thinking'),

  // ----- Research -----
  researchMethods: skill('Research Methodology', ['research methodology', 'research methods', 'experimental design', 'literature review', 'hypothesis', 'experiments', 'research project', 'data collection', 'peer review'], 'Research methodology'),
  labTechniques: skill('Laboratory Techniques', ['laboratory', 'lab techniques', 'spectroscopy', 'chromatography', 'microscopy', 'sample preparation', 'xrd', 'instrumentation', 'titration', 'characterization', 'characterisation'], 'Laboratory techniques'),
  scientificWriting: skill('Scientific Writing & Publications', ['publication', 'publications', 'published', 'research paper', 'journal', 'conference paper', 'ieee', 'thesis', 'scientific writing', 'poster presentation'], 'Scientific writing'),
  modelling: skill('Modelling & Numerical Methods', ['numerical methods', 'computational modelling', 'computational modeling', 'monte carlo', 'mathematical modelling', 'mathematical modeling', 'simulations', 'numerical simulation', 'comsol'], 'Numerical methods'),
  latex: skill('LaTeX & Reference Managers', ['latex', 'overleaf', 'zotero', 'mendeley', 'endnote', 'bibtex'], 'LaTeX'),

  // ----- Teaching -----
  teachingExperience: skill('Teaching Experience', ['teaching', 'taught', 'tutor', 'tutoring', 'teaching assistant', 'classroom', 'coaching', 'trainer', 'conducted classes'], 'Teaching skills'),
  lessonPlanning: skill('Lesson Planning & Curriculum', ['lesson plan', 'lesson plans', 'lesson planning', 'curriculum design', 'curriculum development', 'syllabus', 'course design', 'instructional design'], 'Lesson planning'),
  classroomManagement: skill('Classroom Management', ['classroom management', 'student engagement', 'behaviour management', 'behavior management', 'group activities', 'student discipline'], 'Classroom management'),
  assessmentSkills: skill('Assessment & Evaluation', ['assessment', 'assessments', 'evaluation', 'grading', 'exam preparation', 'question paper', 'rubric', 'rubrics', 'test design', 'formative assessment'], 'Student assessment methods'),
  edTech: skill('Educational Technology', ['google classroom', 'moodle', 'zoom', 'e-learning', 'online teaching', 'educational technology', 'smart board', 'microsoft teams', 'online classes', 'edtech', 'kahoot'], 'Educational technology for teachers'),
  childPsychology: skill('Pedagogy & Child Psychology', ['pedagogy', 'child psychology', 'learning styles', 'inclusive education', 'special education', 'educational psychology', 'child development'], 'Pedagogy'),
  mentoring: skill('Mentoring & Counselling', ['mentoring', 'mentor', 'mentorship', 'counselling', 'counseling', 'guidance', 'peer support'], 'Mentoring skills'),
  teachingQualification: skill('Teaching Qualification', ['b.ed', 'bachelor of education', 'ctet', 'teacher eligibility test', 'teacher training', 'd.ed', 'teaching certification'], 'CTET preparation'),
};

// ---------- 2. Which skills each career looks for ----------
// Keys are career ids from data/careers.js; values are ids from RESUME_SKILLS.

export const CAREER_RESUME_SKILLS = {
  'software-developer': ['htmlCss', 'javascript', 'react', 'python', 'java', 'git', 'sql', 'restApis', 'dataStructures', 'oop', 'testing', 'docker'],
  'data-scientist': ['python', 'sql', 'statistics', 'dataAnalysis', 'dataViz', 'machineLearning', 'deepLearning', 'bigData', 'git'],
  'cybersecurity-analyst': ['networking', 'securityFundamentals', 'pentest', 'cryptography', 'siem', 'vulnerability', 'forensics', 'linux', 'python'],
  'mechanical-engineer': ['cad', 'fea', 'thermoFluids', 'manufacturing', 'machineDesign', 'materials', 'matlab', 'projectManagement'],
  'civil-engineer': ['cad', 'bim', 'structural', 'surveying', 'constructionMgmt', 'geotech', 'concrete', 'buildingCodes', 'projectManagement'],
  'electronics-engineer': ['circuitDesign', 'simTools', 'embedded', 'iot', 'hdl', 'signals', 'cCpp', 'matlab', 'python'],
  'business-analyst': ['sql', 'excel', 'dataViz', 'requirements', 'processModelling', 'agile', 'financialAnalysis', 'presentation', 'marketResearch'],
  entrepreneur: ['businessPlanning', 'productDev', 'marketResearch', 'fundraising', 'sales', 'accountingBasics', 'founderExperience', 'operations'],
  'digital-marketer': ['seo', 'paidAds', 'socialMedia', 'contentMarketing', 'emailMarketing', 'webAnalytics', 'canva', 'brandStrategy'],
  'ui-ux-designer': ['figma', 'userResearch', 'wireframing', 'prototyping', 'designSystems', 'visualDesign', 'accessibility', 'designThinking'],
  'research-scientist': ['researchMethods', 'statistics', 'dataAnalysis', 'python', 'labTechniques', 'scientificWriting', 'modelling', 'latex'],
  teacher: ['teachingExperience', 'lessonPlanning', 'classroomManagement', 'assessmentSkills', 'edTech', 'childPsychology', 'mentoring', 'teachingQualification'],
};

// ---------- 3. Fallback for careers without a detailed list ----------
// Keys are the broad skill ids from SKILLS in data/careers.js, so careers the
// Admin adds still get a (rougher) resume match from their required skills.

const broad = (id, keywords, search) => skill(getSkillLabel(id), keywords, search);

const BROAD_SKILLS = {
  programming: broad('programming', ['programming', 'python', 'java', 'javascript', 'c++', 'coding', 'software development', 'developer'], 'Programming for beginners'),
  problemSolving: broad('problemSolving', ['problem solving', 'problem-solving', 'algorithms', 'leetcode', 'competitive programming', 'hackathon', 'troubleshooting', 'analytical skills'], 'Problem solving skills'),
  criticalThinking: broad('criticalThinking', ['critical thinking', 'analytical', 'analysis', 'research', 'logical reasoning', 'case study'], 'Critical thinking skills'),
  teamwork: broad('teamwork', ['teamwork', 'team player', 'collaborated', 'collaboration', 'group project', 'team project', 'cross-functional', 'worked in a team'], 'Teamwork skills'),
  statistics: broad('statistics', ['statistics', 'statistical', 'regression', 'hypothesis testing', 'probability', 'data analysis', 'spss'], 'Statistics'),
  networking: broad('networking', ['networking', 'tcp/ip', 'firewall', 'network security', 'cybersecurity', 'ccna', 'vpn'], 'Computer networking'),
  technicalDrawing: broad('technicalDrawing', ['technical drawing', 'autocad', 'solidworks', 'cad', 'catia', 'engineering drawing', 'blueprint'], 'Technical drawing and CAD'),
  circuitDesign: broad('circuitDesign', ['circuit design', 'pcb', 'embedded systems', 'microcontroller', 'arduino', 'electronics', 'vhdl', 'verilog'], 'Electronics circuit design'),
  communication: broad('communication', ['communication', 'communicated', 'written communication', 'verbal communication', 'public speaking', 'presentations', 'report writing', 'technical writing'], 'Communication skills'),
  presentation: broad('presentation', ['presentation', 'presentations', 'presented', 'public speaking', 'powerpoint', 'pitching', 'seminar'], 'Presentation skills'),
  leadership: broad('leadership', ['leadership', 'led a team', 'team lead', 'team leader', 'captain', 'president', 'managed a team', 'organised', 'organized', 'coordinator'], 'Leadership skills'),
  financeBasics: broad('financeBasics', ['finance', 'accounting', 'budgeting', 'financial analysis', 'financial modelling', 'cost estimation', 'bookkeeping'], 'Finance basics'),
  creativity: broad('creativity', ['creative', 'creativity', 'design', 'innovation', 'ideation', 'brainstorming', 'storytelling'], 'Creative thinking'),
  contentCreation: broad('contentCreation', ['content creation', 'content writing', 'blogging', 'copywriting', 'video editing', 'social media', 'podcast', 'youtube channel'], 'Content creation'),
  designTools: broad('designTools', ['figma', 'photoshop', 'illustrator', 'canva', 'adobe xd', 'sketch', 'coreldraw'], 'Figma and Canva design'),
  empathy: broad('empathy', ['empathy', 'active listening', 'counselling', 'counseling', 'mentoring', 'peer support', 'volunteer', 'volunteering'], 'Empathy and active listening'),
  researchMethods: broad('researchMethods', ['research methodology', 'research methods', 'literature review', 'experimental design', 'research project', 'thesis', 'publication'], 'Research methodology'),
};

// ---------- 4. What the page and the analyzer use ----------

// Returns { mode, skills }.
//   mode   - 'detailed' (specific skills for this career) or
//            'broad' (the career's general required skills, used for careers
//            that have no detailed list)
//   skills - [{ id, label, keywords, search }]
export const getResumeSkillsForCareer = (career) => {
  const detailedIds = career ? CAREER_RESUME_SKILLS[career.id] : null;

  if (detailedIds && detailedIds.length > 0) {
    return {
      mode: 'detailed',
      skills: detailedIds.filter((id) => RESUME_SKILLS[id]).map((id) => ({ id, ...RESUME_SKILLS[id] })),
    };
  }

  const broadIds = (career && career.requiredSkills) || [];
  return {
    mode: 'broad',
    skills: broadIds.filter((id) => BROAD_SKILLS[id]).map((id) => ({ id, ...BROAD_SKILLS[id] })),
  };
};

// Development check: warn if a career lists a skill that does not exist.
if (import.meta.env && import.meta.env.DEV) {
  Object.entries(CAREER_RESUME_SKILLS).forEach(([careerId, ids]) => {
    ids.forEach((id) => {
      if (!RESUME_SKILLS[id]) {
        console.warn(`PathWise: career "${careerId}" lists the unknown resume skill "${id}".`);
      }
    });
  });
}