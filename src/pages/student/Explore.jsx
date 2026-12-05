// src/pages/student/Explore.jsx
// ---------------------------------------------------------------------------
// Explore page (route "/student/explore") with three tabs:
//   Careers  - search/filter careers, open a detail window
//   Courses  - search/filter courses, see related careers and colleges
//   Colleges - search/filter colleges, see the courses each one offers
//
// Data comes from localStorage (storage.js), so anything the Admin adds or
// edits on the Careers & Courses page appears here. The suitability shown in
// the career detail window comes from the same recommendation engine as the
// Recommendations page.
// ---------------------------------------------------------------------------

import { useMemo, useState } from 'react';
import { Briefcase, BookOpen, Building2, MapPin, Clock, Sparkles, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getCareers, getCourses, getColleges } from '../../services/storage';
import { getRecommendationsForStudent, getSuitabilityInfo } from '../../services/recommendationEngine';
import {
  getCareerCourses,
  getSkillLabel,
  getInterestLabel,
  getSubjectLabel,
} from '../../data/careers';
import {
  PageHeader,
  Card,
  Tabs,
  Badge,
  TagList,
  SearchInput,
  Select,
  Modal,
  Button,
  EmptyState,
  ProgressBar,
} from '../../components/ui';

const TABS = [
  { id: 'careers', label: 'Careers', icon: Briefcase },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'colleges', label: 'Colleges', icon: Building2 },
];

const LEVEL_VARIANT = { Undergraduate: 'primary', Postgraduate: 'info', Certification: 'warning' };

// Case-insensitive "contains" check across several text fields.
const matchesSearch = (search, fields) => {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return fields.some((field) => String(field || '').toLowerCase().includes(query));
};

export default function Explore() {
  const { user } = useAuth();

  // Read the catalogue and this student's match scores once per visit.
  const careers = useMemo(() => getCareers(), []);
  const courses = useMemo(() => getCourses(), []);
  const colleges = useMemo(() => getColleges(), []);
  const recommendationData = useMemo(() => getRecommendationsForStudent(user.id), [user.id]);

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

  const [activeTab, setActiveTab] = useState('careers');
  const [selectedCareer, setSelectedCareer] = useState(null);

  // Filters (kept separately for each tab)
  const [careerSearch, setCareerSearch] = useState('');
  const [careerCategory, setCareerCategory] = useState('');
  const [courseSearch, setCourseSearch] = useState('');
  const [courseLevel, setCourseLevel] = useState('');
  const [collegeSearch, setCollegeSearch] = useState('');
  const [collegeType, setCollegeType] = useState('');
  const [collegeState, setCollegeState] = useState('');

  // Option lists for the filter dropdowns.
  const categories = [...new Set(careers.map((career) => career.category).filter(Boolean))].sort();
  const levels = [...new Set(courses.map((course) => course.level).filter(Boolean))].sort();
  const states = [...new Set(colleges.map((college) => college.state).filter(Boolean))].sort();
  const collegeTypes = [...new Set(colleges.map((college) => college.type).filter(Boolean))].sort();

  // ---------- Filtered lists ----------

  const filteredCareers = careers.filter(
    (career) =>
      (!careerCategory || career.category === careerCategory) &&
      matchesSearch(careerSearch, [
        career.title,
        career.category,
        career.description,
        ...(career.requiredSkills || []).map(getSkillLabel),
      ])
  );

  const filteredCourses = courses.filter(
    (course) =>
      (!courseLevel || course.level === courseLevel) &&
      matchesSearch(courseSearch, [course.name, course.level, course.description])
  );

  const courseName = (courseId) => {
    const course = courses.find((item) => item.id === courseId);
    return course ? course.name : null;
  };

  const filteredColleges = colleges.filter(
    (college) =>
      (!collegeType || college.type === collegeType) &&
      (!collegeState || college.state === collegeState) &&
      matchesSearch(collegeSearch, [
        college.name,
        college.city,
        college.state,
        college.description,
        ...(college.courseIds || []).map(courseName),
      ])
  );

  // ---------- Career detail helpers ----------

  // The three school subjects that matter most for a career.
  const getKeySubjects = (career) =>
    Object.entries(career.subjectWeights || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id]) => getSubjectLabel(id));

  const selectedCourses = selectedCareer ? getCareerCourses(selectedCareer, courses) : [];

  // ---------- Render ----------

  return (
    <div>
      <PageHeader
        title="Explore"
        subtitle="Research careers, courses and colleges before you decide on your path."
      />

      <Tabs
        tabs={TABS.map((tab) => ({
          ...tab,
          count: { careers: careers.length, courses: courses.length, colleges: colleges.length }[tab.id],
        }))}
        active={activeTab}
        onChange={setActiveTab}
      />

      {/* ---------- Careers ---------- */}
      {activeTab === 'careers' && (
        <div>
          <div className="flex gap-2 flex-wrap items-center mb-2">
            <SearchInput
              value={careerSearch}
              onChange={(event) => setCareerSearch(event.target.value)}
              placeholder="Search careers or skills..."
            />
            <div style={{ minWidth: 200 }}>
              <Select
                aria-label="Filter by category"
                placeholder="All categories"
                options={categories}
                value={careerCategory}
                onChange={(event) => setCareerCategory(event.target.value)}
              />
            </div>
          </div>

          {filteredCareers.length === 0 ? (
            <Card>
              <EmptyState
                icon={Search}
                title="No careers found"
                message="Try a different search or category."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-1"
                    onClick={() => {
                      setCareerSearch('');
                      setCareerCategory('');
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="grid-auto">
              {filteredCareers.map((career) => {
                const suitability = suitabilityById[career.id];
                const info = suitability !== undefined ? getSuitabilityInfo(suitability) : null;
                return (
                  <div key={career.id} className="card card-hover card-body flex flex-col">
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <div>
                        <h3 className="mb-0">{career.title}</h3>
                        <Badge variant="neutral">{career.category}</Badge>
                      </div>
                      {info && <Badge variant={info.variant}>{suitability}% match</Badge>}
                    </div>
                    <p className="text-muted text-small flex-1">{career.description}</p>
                    <div className="mb-2">
                      <TagList items={(career.requiredSkills || []).slice(0, 4).map(getSkillLabel)} />
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => setSelectedCareer(career)}>
                      View details
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ---------- Courses ---------- */}
      {activeTab === 'courses' && (
        <div>
          <div className="flex gap-2 flex-wrap items-center mb-2">
            <SearchInput
              value={courseSearch}
              onChange={(event) => setCourseSearch(event.target.value)}
              placeholder="Search courses..."
            />
            <div style={{ minWidth: 200 }}>
              <Select
                aria-label="Filter by level"
                placeholder="All levels"
                options={levels}
                value={courseLevel}
                onChange={(event) => setCourseLevel(event.target.value)}
              />
            </div>
          </div>

          {filteredCourses.length === 0 ? (
            <Card>
              <EmptyState
                icon={Search}
                title="No courses found"
                message="Try a different search or level."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-1"
                    onClick={() => {
                      setCourseSearch('');
                      setCourseLevel('');
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="grid-auto">
              {filteredCourses.map((course) => {
                const relatedCareers = careers.filter((career) => (career.courseIds || []).includes(course.id));
                const offeredBy = colleges.filter((college) => (college.courseIds || []).includes(course.id));
                return (
                  <div key={course.id} className="card card-body flex flex-col">
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <h3 className="mb-0">{course.name}</h3>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap mb-1">
                      <Badge variant={LEVEL_VARIANT[course.level] || 'neutral'}>{course.level}</Badge>
                      <span className="text-small text-muted">
                        <Clock size={13} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> {course.duration}
                      </span>
                    </div>
                    <p className="text-muted text-small">{course.description}</p>

                    <div className="career-section-title" style={{ marginTop: 0 }}>
                      Leads to careers
                    </div>
                    {relatedCareers.length > 0 ? (
                      <TagList items={relatedCareers.map((career) => career.title)} />
                    ) : (
                      <span className="text-small text-faint">Not linked to a career yet</span>
                    )}

                    <div className="career-section-title">Offered by</div>
                    {offeredBy.length > 0 ? (
                      <div className="text-small">{offeredBy.map((college) => college.name).join(', ')}</div>
                    ) : (
                      <span className="text-small text-faint">No listed colleges yet</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ---------- Colleges ---------- */}
      {activeTab === 'colleges' && (
        <div>
          <div className="flex gap-2 flex-wrap items-center mb-2">
            <SearchInput
              value={collegeSearch}
              onChange={(event) => setCollegeSearch(event.target.value)}
              placeholder="Search colleges, cities or courses..."
            />
            <div style={{ minWidth: 160 }}>
              <Select
                aria-label="Filter by type"
                placeholder="All types"
                options={collegeTypes}
                value={collegeType}
                onChange={(event) => setCollegeType(event.target.value)}
              />
            </div>
            <div style={{ minWidth: 180 }}>
              <Select
                aria-label="Filter by state"
                placeholder="All states"
                options={states}
                value={collegeState}
                onChange={(event) => setCollegeState(event.target.value)}
              />
            </div>
          </div>

          <p className="text-small text-muted">
            College details are indicative and meant for exploration only. Please confirm courses, fees and admission
            rules on each college&apos;s official website.
          </p>

          {filteredColleges.length === 0 ? (
            <Card>
              <EmptyState
                icon={Search}
                title="No colleges found"
                message="Try a different search, type or state."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-1"
                    onClick={() => {
                      setCollegeSearch('');
                      setCollegeType('');
                      setCollegeState('');
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="grid-auto">
              {filteredColleges.map((college) => (
                <div key={college.id} className="card card-body flex flex-col">
                  <div className="flex items-start justify-between gap-1 mb-1">
                    <h3 className="mb-0">{college.name}</h3>
                    <Badge variant={college.type === 'Government' ? 'success' : 'info'}>{college.type}</Badge>
                  </div>
                  <div className="text-small text-muted mb-1">
                    <MapPin size={13} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> {college.city},{' '}
                    {college.state}
                  </div>
                  <p className="text-muted text-small">{college.description}</p>
                  <div className="text-small mb-1">
                    <span className="fw-600">Entrance exam:</span> {college.entranceExam}
                  </div>
                  <div className="career-section-title" style={{ marginTop: 0 }}>
                    Courses offered
                  </div>
                  <TagList items={(college.courseIds || []).map(courseName).filter(Boolean)} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------- Career detail window ---------- */}
      <Modal
        isOpen={Boolean(selectedCareer)}
        onClose={() => setSelectedCareer(null)}
        title={selectedCareer ? selectedCareer.title : ''}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelectedCareer(null)}>
              Close
            </Button>
            <Button to="/student/recommendations" icon={Sparkles}>
              See my recommendations
            </Button>
          </>
        }
      >
        {selectedCareer && (
          <div>
            <div className="flex items-center gap-1 flex-wrap mb-1">
              <Badge variant="neutral">{selectedCareer.category}</Badge>
            </div>
            <p>{selectedCareer.description}</p>

            {suitabilityById[selectedCareer.id] !== undefined && (
              <div className="why-box mb-2">
                <ProgressBar
                  label="Your suitability for this career"
                  value={suitabilityById[selectedCareer.id]}
                  tone={suitabilityById[selectedCareer.id] >= 65 ? 'success' : ''}
                />
              </div>
            )}

            <div className="grid-2">
              <div>
                <div className="career-section-title" style={{ marginTop: 0 }}>
                  Key school subjects
                </div>
                <TagList items={getKeySubjects(selectedCareer)} />

                <div className="career-section-title">Suits people interested in</div>
                <TagList items={(selectedCareer.interests || []).map(getInterestLabel)} />
              </div>
              <div>
                <div className="career-section-title" style={{ marginTop: 0 }}>
                  Required skills
                </div>
                <TagList items={(selectedCareer.requiredSkills || []).map(getSkillLabel)} />
              </div>
            </div>

            <div className="career-section-title">Suggested courses</div>
            {selectedCourses.length === 0 ? (
              <p className="text-muted text-small mb-0">No courses are listed for this career yet.</p>
            ) : (
              <ul className="course-list">
                {selectedCourses.map((course) => (
                  <li key={course.id}>
                    <span className="fw-600">{course.name}</span>{' '}
                    <span className="text-muted">
                      ({course.level}, {course.duration})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}