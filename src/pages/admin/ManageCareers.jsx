// src/pages/admin/ManageCareers.jsx
// ---------------------------------------------------------------------------
// Admin "Careers & Courses" page (route "/admin/careers") with two tabs:
//   Careers - add, edit, delete careers (including the weights the
//             recommendation engine uses)
//   Courses - add, edit, delete courses
//
// Data is stored in localStorage through storage.js. The Student pages and
// the recommendation engine read the same lists, so changes made here show
// up immediately for students.
//
// Weights are entered as "importance" from 0 to 100 and stored as decimals
// (0.3 = 30). The engine normalises them, so they do not need to add up to
// 100.
// ---------------------------------------------------------------------------

import { useMemo, useState } from 'react';
import { Briefcase, BookOpen, Plus, Pencil, Trash2, Save } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  getCareers,
  saveCareers,
  getCourses,
  saveCourses,
  getAllProgress,
  generateId,
} from '../../services/storage';
import {
  SUBJECTS,
  APTITUDE_DIMENSIONS,
  PERSONALITY_TRAITS,
  INTERESTS,
  SKILLS,
  getSkillLabel,
} from '../../data/careers';
import {
  PageHeader,
  Card,
  Tabs,
  Button,
  Badge,
  TagList,
  SearchInput,
  Select,
  DataTable,
  Modal,
  Input,
  Textarea,
  ChipGroup,
  ConfirmDialog,
  Alert,
} from '../../components/ui';

const COURSE_LEVELS = ['Undergraduate', 'Postgraduate', 'Diploma', 'Certification'];
const LEVEL_VARIANT = { Undergraduate: 'primary', Postgraduate: 'info', Diploma: 'success', Certification: 'warning' };

// ---------- Weight helpers ----------

// { logical: 0.45 } -> { logical: '45', numerical: '' } (text for the form)
const weightsToText = (weights = {}, list) => {
  const text = {};
  list.forEach((item) => {
    const value = weights[item.id];
    text[item.id] = typeof value === 'number' && value > 0 ? String(Math.round(value * 100)) : '';
  });
  return text;
};

// Converts the form text back to decimals. Returns { weights, error }.
const parseWeights = (text, list) => {
  const weights = {};
  let error = '';
  list.forEach((item) => {
    const raw = (text[item.id] || '').trim();
    if (raw === '') return;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      error = 'Each importance value must be between 0 and 100.';
      return;
    }
    if (value > 0) weights[item.id] = Math.round(value) / 100;
  });
  if (!error && Object.keys(weights).length === 0) error = 'Give at least one item an importance above 0.';
  return { weights, error };
};

const EMPTY_CAREER = {
  title: '',
  category: '',
  description: '',
  interests: [],
  requiredSkills: [],
  courseIds: [],
  subjectWeights: weightsToText({}, SUBJECTS),
  aptitudeWeights: weightsToText({}, APTITUDE_DIMENSIONS),
  personalityWeights: weightsToText({}, PERSONALITY_TRAITS),
};

const EMPTY_COURSE = { name: '', level: '', duration: '', description: '' };

const matchesSearch = (search, fields) => {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return fields.some((field) => String(field || '').toLowerCase().includes(query));
};

// One group of importance inputs (subjects, aptitude areas or personality traits).
function WeightFields({ title, hint, list, values, onChange, error }) {
  return (
    <div className="form-group">
      <div className="form-label">
        {title}
        <span className="required">*</span>
      </div>
      <div className="form-hint" style={{ marginBottom: '0.6rem' }}>
        {hint}
      </div>
      <div className="form-row-3">
        {list.map((item) => (
          <Input
            key={item.id}
            label={item.label}
            type="number"
            min="0"
            max="100"
            step="5"
            placeholder="0"
            value={values[item.id]}
            onChange={(event) => onChange(item.id, event.target.value)}
          />
        ))}
      </div>
      {error && <div className="form-error">{error}</div>}
    </div>
  );
}

export default function ManageCareers() {
  const toast = useToast();

  const [catalogue, setCatalogue] = useState(() => ({
    careers: getCareers(),
    courses: getCourses(),
    progress: getAllProgress(),
  }));
  const [tab, setTab] = useState('careers');

  // Filters
  const [careerSearch, setCareerSearch] = useState('');
  const [careerCategory, setCareerCategory] = useState('');
  const [courseSearch, setCourseSearch] = useState('');
  const [courseLevel, setCourseLevel] = useState('');

  // Career window
  const [careerDialog, setCareerDialog] = useState(null); // { mode, career }
  const [careerForm, setCareerForm] = useState(EMPTY_CAREER);
  const [careerErrors, setCareerErrors] = useState({});
  const [deleteCareerTarget, setDeleteCareerTarget] = useState(null);

  // Course window
  const [courseDialog, setCourseDialog] = useState(null); // { mode, course }
  const [courseForm, setCourseForm] = useState(EMPTY_COURSE);
  const [courseErrors, setCourseErrors] = useState({});
  const [deleteCourseTarget, setDeleteCourseTarget] = useState(null);

  const { careers, courses, progress } = catalogue;

  const refresh = () =>
    setCatalogue({ careers: getCareers(), courses: getCourses(), progress: getAllProgress() });

  const categories = useMemo(
    () => [...new Set(careers.map((career) => career.category).filter(Boolean))].sort(),
    [careers]
  );

  // ---------- Careers: open / change ----------

  const openAddCareer = () => {
    setCareerDialog({ mode: 'add', career: null });
    setCareerForm(EMPTY_CAREER);
    setCareerErrors({});
  };

  const openEditCareer = (career) => {
    setCareerDialog({ mode: 'edit', career });
    setCareerForm({
      title: career.title || '',
      category: career.category || '',
      description: career.description || '',
      interests: career.interests || [],
      requiredSkills: career.requiredSkills || [],
      courseIds: career.courseIds || [],
      subjectWeights: weightsToText(career.subjectWeights, SUBJECTS),
      aptitudeWeights: weightsToText(career.aptitudeWeights, APTITUDE_DIMENSIONS),
      personalityWeights: weightsToText(career.personalityWeights, PERSONALITY_TRAITS),
    });
    setCareerErrors({});
  };

  const closeCareerDialog = () => setCareerDialog(null);

  const handleCareerChange = (event) => {
    const { name, value } = event.target;
    setCareerForm((current) => ({ ...current, [name]: value }));
    setCareerErrors((current) => ({ ...current, [name]: '' }));
  };

  const toggleCareerItem = (field) => (id) => {
    setCareerForm((current) => ({
      ...current,
      [field]: current[field].includes(id) ? current[field].filter((item) => item !== id) : [...current[field], id],
    }));
    setCareerErrors((current) => ({ ...current, [field]: '' }));
  };

  const changeWeight = (group) => (id, value) => {
    setCareerForm((current) => ({ ...current, [group]: { ...current[group], [id]: value } }));
    setCareerErrors((current) => ({ ...current, [group]: '' }));
  };

  const handleSaveCareer = (event) => {
    if (event) event.preventDefault();
    const errors = {};

    if (careerForm.title.trim().length < 3) errors.title = 'Please enter the career title.';
    else {
      const duplicate = getCareers().some(
        (career) =>
          career.title.trim().toLowerCase() === careerForm.title.trim().toLowerCase() &&
          (!careerDialog.career || career.id !== careerDialog.career.id)
      );
      if (duplicate) errors.title = 'A career with this title already exists.';
    }
    if (careerForm.category.trim().length < 3) errors.category = 'Please enter a category.';
    if (careerForm.description.trim().length < 20) errors.description = 'Please write at least 20 characters.';
    if (careerForm.interests.length === 0) errors.interests = 'Choose at least one interest.';
    if (careerForm.requiredSkills.length === 0) errors.requiredSkills = 'Choose at least one required skill.';

    const subjects = parseWeights(careerForm.subjectWeights, SUBJECTS);
    const aptitude = parseWeights(careerForm.aptitudeWeights, APTITUDE_DIMENSIONS);
    const personality = parseWeights(careerForm.personalityWeights, PERSONALITY_TRAITS);
    if (subjects.error) errors.subjectWeights = subjects.error;
    if (aptitude.error) errors.aptitudeWeights = aptitude.error;
    if (personality.error) errors.personalityWeights = personality.error;

    setCareerErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const data = {
      title: careerForm.title.trim(),
      category: careerForm.category.trim(),
      description: careerForm.description.trim(),
      requiredSkills: careerForm.requiredSkills,
      interests: careerForm.interests,
      subjectWeights: subjects.weights,
      aptitudeWeights: aptitude.weights,
      personalityWeights: personality.weights,
      courseIds: careerForm.courseIds,
    };

    const stored = getCareers();
    if (careerDialog.mode === 'add') {
      saveCareers([...stored, { id: generateId('career'), ...data }]);
      toast.success(`${data.title} was added. Students can now be matched with it.`);
    } else {
      saveCareers(stored.map((career) => (career.id === careerDialog.career.id ? { ...career, ...data } : career)));
      toast.success(`${data.title} was updated.`);
    }
    closeCareerDialog();
    refresh();
  };

  const confirmDeleteCareer = () => {
    saveCareers(getCareers().filter((career) => career.id !== deleteCareerTarget.id));
    toast.success(`${deleteCareerTarget.title} was deleted.`);
    setDeleteCareerTarget(null);
    refresh();
  };

  // ---------- Courses: open / change ----------

  const openAddCourse = () => {
    setCourseDialog({ mode: 'add', course: null });
    setCourseForm(EMPTY_COURSE);
    setCourseErrors({});
  };

  const openEditCourse = (course) => {
    setCourseDialog({ mode: 'edit', course });
    setCourseForm({
      name: course.name || '',
      level: course.level || '',
      duration: course.duration || '',
      description: course.description || '',
    });
    setCourseErrors({});
  };

  const closeCourseDialog = () => setCourseDialog(null);

  const handleCourseChange = (event) => {
    const { name, value } = event.target;
    setCourseForm((current) => ({ ...current, [name]: value }));
    setCourseErrors((current) => ({ ...current, [name]: '' }));
  };

  const handleSaveCourse = (event) => {
    if (event) event.preventDefault();
    const errors = {};

    if (courseForm.name.trim().length < 3) errors.name = 'Please enter the course name.';
    else {
      const duplicate = getCourses().some(
        (course) =>
          course.name.trim().toLowerCase() === courseForm.name.trim().toLowerCase() &&
          (!courseDialog.course || course.id !== courseDialog.course.id)
      );
      if (duplicate) errors.name = 'A course with this name already exists.';
    }
    if (!courseForm.level) errors.level = 'Please choose a level.';
    if (!courseForm.duration.trim()) errors.duration = 'Please enter the duration, for example "3 years".';
    if (courseForm.description.trim().length < 10) errors.description = 'Please write at least 10 characters.';

    setCourseErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const data = {
      name: courseForm.name.trim(),
      level: courseForm.level,
      duration: courseForm.duration.trim(),
      description: courseForm.description.trim(),
    };

    const stored = getCourses();
    if (courseDialog.mode === 'add') {
      saveCourses([...stored, { id: generateId('course'), ...data }]);
      toast.success(`${data.name} was added.`);
    } else {
      saveCourses(stored.map((course) => (course.id === courseDialog.course.id ? { ...course, ...data } : course)));
      toast.success(`${data.name} was updated.`);
    }
    closeCourseDialog();
    refresh();
  };

  // Deleting a course also removes it from every career that suggests it.
  const confirmDeleteCourse = () => {
    const id = deleteCourseTarget.id;
    saveCareers(
      getCareers().map((career) => ({
        ...career,
        courseIds: (career.courseIds || []).filter((courseId) => courseId !== id),
      }))
    );
    saveCourses(getCourses().filter((course) => course.id !== id));
    toast.success(`${deleteCourseTarget.name} was deleted.`);
    setDeleteCourseTarget(null);
    refresh();
  };

  // ---------- Table data ----------

  const careerRows = careers.filter(
    (career) =>
      (!careerCategory || career.category === careerCategory) &&
      matchesSearch(careerSearch, [career.title, career.category, career.description])
  );
  const courseRows = courses
    .filter(
      (course) =>
        (!courseLevel || course.level === courseLevel) &&
        matchesSearch(courseSearch, [course.name, course.level, course.description])
    )
    .map((course) => ({
      ...course,
      careerCount: careers.filter((career) => (career.courseIds || []).includes(course.id)).length,
    }));

  const careerColumns = [
    {
      key: 'title',
      header: 'Career',
      render: (row) => (
        <div>
          <div className="fw-600">{row.title}</div>
          <div className="text-small text-muted truncate" style={{ maxWidth: 340 }}>
            {row.description}
          </div>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (row) => <Badge variant="neutral">{row.category}</Badge> },
    {
      key: 'skills',
      header: 'Required skills',
      render: (row) => <TagList items={(row.requiredSkills || []).slice(0, 3).map(getSkillLabel)} />,
    },
    { key: 'courses', header: 'Courses', render: (row) => (row.courseIds || []).length },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="table-actions">
          <Button variant="secondary" size="sm" icon={Pencil} onClick={() => openEditCareer(row)}>
            Edit
          </Button>
          <Button variant="danger" size="sm" icon={Trash2} onClick={() => setDeleteCareerTarget(row)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const courseColumns = [
    {
      key: 'name',
      header: 'Course',
      render: (row) => (
        <div>
          <div className="fw-600">{row.name}</div>
          <div className="text-small text-muted truncate" style={{ maxWidth: 380 }}>
            {row.description}
          </div>
        </div>
      ),
    },
    {
      key: 'level',
      header: 'Level',
      render: (row) => <Badge variant={LEVEL_VARIANT[row.level] || 'neutral'}>{row.level}</Badge>,
    },
    { key: 'duration', header: 'Duration' },
    { key: 'careerCount', header: 'Used by careers' },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="table-actions">
          <Button variant="secondary" size="sm" icon={Pencil} onClick={() => openEditCourse(row)}>
            Edit
          </Button>
          <Button variant="danger" size="sm" icon={Trash2} onClick={() => setDeleteCourseTarget(row)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const trackingCount = deleteCareerTarget
    ? progress.filter((record) => record.careerId === deleteCareerTarget.id).length
    : 0;
  const deleteCourseUsage = deleteCourseTarget
    ? careers.filter((career) => (career.courseIds || []).includes(deleteCourseTarget.id)).length
    : 0;

  const isCareerTab = tab === 'careers';
  const tabs = [
    { id: 'careers', label: 'Careers', icon: Briefcase, count: careers.length },
    { id: 'courses', label: 'Courses', icon: BookOpen, count: courses.length },
  ];

  return (
    <div>
      <PageHeader
        title="Careers & Courses"
        subtitle="Manage the catalogue that students explore and that the recommendation engine uses."
        actions={
          <Button icon={Plus} onClick={isCareerTab ? openAddCareer : openAddCourse}>
            Add {isCareerTab ? 'career' : 'course'}
          </Button>
        }
      />

      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {/* ---------- Careers ---------- */}
      {isCareerTab && (
        <Card
          padded={false}
          title={`Careers (${careerRows.length})`}
          actions={
            <div className="flex gap-1 flex-wrap items-center">
              <SearchInput
                value={careerSearch}
                onChange={(event) => setCareerSearch(event.target.value)}
                placeholder="Search careers..."
              />
              <div style={{ minWidth: 180 }}>
                <Select
                  aria-label="Filter by category"
                  placeholder="All categories"
                  options={categories}
                  value={careerCategory}
                  onChange={(event) => setCareerCategory(event.target.value)}
                />
              </div>
            </div>
          }
        >
          <DataTable
            columns={careerColumns}
            rows={careerRows}
            emptyIcon={Briefcase}
            emptyTitle="No careers found"
            emptyMessage={careerSearch || careerCategory ? 'Try a different search or category.' : 'Add a career to get started.'}
          />
        </Card>
      )}

      {/* ---------- Courses ---------- */}
      {!isCareerTab && (
        <Card
          padded={false}
          title={`Courses (${courseRows.length})`}
          actions={
            <div className="flex gap-1 flex-wrap items-center">
              <SearchInput
                value={courseSearch}
                onChange={(event) => setCourseSearch(event.target.value)}
                placeholder="Search courses..."
              />
              <div style={{ minWidth: 170 }}>
                <Select
                  aria-label="Filter by level"
                  placeholder="All levels"
                  options={COURSE_LEVELS}
                  value={courseLevel}
                  onChange={(event) => setCourseLevel(event.target.value)}
                />
              </div>
            </div>
          }
        >
          <DataTable
            columns={courseColumns}
            rows={courseRows}
            emptyIcon={BookOpen}
            emptyTitle="No courses found"
            emptyMessage={courseSearch || courseLevel ? 'Try a different search or level.' : 'Add a course to get started.'}
          />
        </Card>
      )}

      {/* ---------- Career window ---------- */}
      <Modal
        isOpen={Boolean(careerDialog)}
        onClose={closeCareerDialog}
        title={careerDialog && careerDialog.mode === 'add' ? 'Add career' : 'Edit career'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeCareerDialog}>
              Cancel
            </Button>
            <Button icon={Save} onClick={handleSaveCareer}>
              {careerDialog && careerDialog.mode === 'add' ? 'Add career' : 'Save changes'}
            </Button>
          </>
        }
      >
        {careerDialog && (
          <form onSubmit={handleSaveCareer} noValidate>
            <div className="form-row">
              <Input
                label="Title"
                name="title"
                value={careerForm.title}
                onChange={handleCareerChange}
                error={careerErrors.title}
                required
              />
              <div>
                <Input
                  label="Category"
                  name="category"
                  list="career-category-list"
                  placeholder="For example: Technology"
                  value={careerForm.category}
                  onChange={handleCareerChange}
                  error={careerErrors.category}
                  required
                />
                <datalist id="career-category-list">
                  {categories.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
              </div>
            </div>
            <Textarea
              label="Description"
              name="description"
              value={careerForm.description}
              onChange={handleCareerChange}
              error={careerErrors.description}
              required
            />

            <div className="form-group">
              <div className="form-label">
                Interests that suit this career<span className="required">*</span>
              </div>
              <ChipGroup options={INTERESTS} selected={careerForm.interests} onToggle={toggleCareerItem('interests')} />
              {careerErrors.interests && <div className="form-error">{careerErrors.interests}</div>}
            </div>

            <div className="form-group">
              <div className="form-label">
                Required skills<span className="required">*</span>
              </div>
              <ChipGroup
                options={SKILLS}
                selected={careerForm.requiredSkills}
                onToggle={toggleCareerItem('requiredSkills')}
              />
              {careerErrors.requiredSkills && <div className="form-error">{careerErrors.requiredSkills}</div>}
            </div>

            <div className="form-group">
              <div className="form-label">Suggested courses</div>
              {courses.length === 0 ? (
                <div className="form-hint">Add courses in the Courses tab first.</div>
              ) : (
                <ChipGroup
                  options={courses.map((course) => ({ id: course.id, label: course.name }))}
                  selected={careerForm.courseIds}
                  onToggle={toggleCareerItem('courseIds')}
                />
              )}
            </div>

            <Alert variant="info" className="mb-2">
              Importance values tell the recommendation engine how much each item matters for this career. Use 0 to
              100; they do not need to add up to 100. Leave an item empty if it is not relevant.
            </Alert>

            <WeightFields
              title="School subjects"
              hint="Matched against the student's marks."
              list={SUBJECTS}
              values={careerForm.subjectWeights}
              onChange={changeWeight('subjectWeights')}
              error={careerErrors.subjectWeights}
            />
            <WeightFields
              title="Aptitude areas"
              hint="Matched against the student's aptitude assessment scores."
              list={APTITUDE_DIMENSIONS}
              values={careerForm.aptitudeWeights}
              onChange={changeWeight('aptitudeWeights')}
              error={careerErrors.aptitudeWeights}
            />
            <WeightFields
              title="Personality traits"
              hint="Matched against the student's personality assessment scores."
              list={PERSONALITY_TRAITS}
              values={careerForm.personalityWeights}
              onChange={changeWeight('personalityWeights')}
              error={careerErrors.personalityWeights}
            />
          </form>
        )}
      </Modal>

      {/* ---------- Course window ---------- */}
      <Modal
        isOpen={Boolean(courseDialog)}
        onClose={closeCourseDialog}
        title={courseDialog && courseDialog.mode === 'add' ? 'Add course' : 'Edit course'}
        footer={
          <>
            <Button variant="secondary" onClick={closeCourseDialog}>
              Cancel
            </Button>
            <Button icon={Save} onClick={handleSaveCourse}>
              {courseDialog && courseDialog.mode === 'add' ? 'Add course' : 'Save changes'}
            </Button>
          </>
        }
      >
        {courseDialog && (
          <form onSubmit={handleSaveCourse} noValidate>
            <Input
              label="Course name"
              name="name"
              value={courseForm.name}
              onChange={handleCourseChange}
              error={courseErrors.name}
              required
            />
            <div className="form-row">
              <Select
                label="Level"
                name="level"
                placeholder="Select level"
                options={COURSE_LEVELS}
                value={courseForm.level}
                onChange={handleCourseChange}
                error={courseErrors.level}
                required
              />
              <Input
                label="Duration"
                name="duration"
                placeholder="For example: 3 years"
                value={courseForm.duration}
                onChange={handleCourseChange}
                error={courseErrors.duration}
                required
              />
            </div>
            <Textarea
              label="Description"
              name="description"
              value={courseForm.description}
              onChange={handleCourseChange}
              error={courseErrors.description}
              required
            />
          </form>
        )}
      </Modal>

      {/* ---------- Delete confirmations ---------- */}
      <ConfirmDialog
        isOpen={Boolean(deleteCareerTarget)}
        title="Delete this career?"
        message={
          deleteCareerTarget
            ? `${deleteCareerTarget.title} will no longer appear in recommendations or in Explore.${
                trackingCount > 0
                  ? ` ${trackingCount} student${trackingCount === 1 ? ' is' : 's are'} tracking it and will be asked to choose a new career goal.`
                  : ''
              } This cannot be undone.`
            : ''
        }
        confirmLabel="Delete career"
        onConfirm={confirmDeleteCareer}
        onCancel={() => setDeleteCareerTarget(null)}
      />
      <ConfirmDialog
        isOpen={Boolean(deleteCourseTarget)}
        title="Delete this course?"
        message={
          deleteCourseTarget
            ? `${deleteCourseTarget.name} will be removed from the catalogue${
                deleteCourseUsage > 0
                  ? ` and from the ${deleteCourseUsage} career${deleteCourseUsage === 1 ? '' : 's'} that suggest${deleteCourseUsage === 1 ? 's' : ''} it`
                  : ''
              }. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete course"
        onConfirm={confirmDeleteCourse}
        onCancel={() => setDeleteCourseTarget(null)}
      />
    </div>
  );
}