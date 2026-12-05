// src/pages/student/StudentProfile.jsx
// ---------------------------------------------------------------------------
// Student profile page (route "/student/profile").
//
// Four tabs, each saved independently:
//   1. Personal details   - account fields (name, email, phone) + profile fields
//   2. Academic marks     - 0-100 marks for each subject
//   3. Interests & skills - chips from the lists in data/careers.js
//   4. Account            - change password
//
// Each save re-reads the stored profile and merges only that tab's fields, so
// unsaved edits in another tab are never written by accident.
// ---------------------------------------------------------------------------

import { useMemo, useState } from 'react';
import { UserCircle, BookOpen, Lightbulb, KeyRound, Save } from 'lucide-react';
import { useAuth, isValidEmail, isValidPhone, MIN_PASSWORD_LENGTH } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getProfile, saveProfile, getLatestResult, getCareers } from '../../services/storage';
import { getProfileCompleteness } from '../../services/recommendationEngine';
import { formatDateTime, getTodayString } from '../../services/appointments';
import { SUBJECTS, INTERESTS, SKILLS } from '../../data/careers';
import { GENDER_OPTIONS, EDUCATION_LEVELS } from '../../data/demoData';
import {
  PageHeader,
  Card,
  Tabs,
  Input,
  Select,
  Textarea,
  ChipGroup,
  Button,
  ProgressBar,
  Alert,
  Avatar,
} from '../../components/ui';

const TABS = [
  { id: 'personal', label: 'Personal Details', icon: UserCircle },
  { id: 'marks', label: 'Academic Marks', icon: BookOpen },
  { id: 'interests', label: 'Interests & Skills', icon: Lightbulb },
  { id: 'account', label: 'Account', icon: KeyRound },
];

// Marks are kept as text while the student types, then converted on save.
const marksToText = (marks = {}) => {
  const text = {};
  SUBJECTS.forEach((subject) => {
    const value = marks[subject.id];
    text[subject.id] = value === undefined || value === null ? '' : String(value);
  });
  return text;
};

export default function StudentProfile() {
  const { user, updateCurrentUser, changePassword } = useAuth();
  const toast = useToast();

  // The profile as last saved (used for the completion bar and "last updated").
  const [saved, setSaved] = useState(() => getProfile(user.id));
  const latestResult = useMemo(() => getLatestResult(user.id), [user.id]);
  const careers = useMemo(() => getCareers(), []);

  const [activeTab, setActiveTab] = useState('personal');

  // Draft values for each tab.
  const [personal, setPersonal] = useState(() => ({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || saved.phone || '',
    dateOfBirth: saved.dateOfBirth || '',
    gender: saved.gender || '',
    institution: saved.institution || '',
    educationLevel: saved.educationLevel || '',
    city: saved.city || '',
    about: saved.about || '',
    careerGoal: saved.careerGoal || '',
  }));
  const [marks, setMarks] = useState(() => marksToText(saved.marks));
  const [interests, setInterests] = useState(() => saved.interests || []);
  const [skills, setSkills] = useState(() => saved.skills || []);
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });

  const [personalErrors, setPersonalErrors] = useState({});
  const [marksErrors, setMarksErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});

  const completeness = getProfileCompleteness(saved, latestResult);

  // ---------- Personal details ----------

  const handlePersonalChange = (event) => {
    const { name, value } = event.target;
    setPersonal((current) => ({ ...current, [name]: value }));
    setPersonalErrors((current) => ({ ...current, [name]: '' }));
  };

  const validatePersonal = () => {
    const errors = {};
    if (personal.name.trim().length < 2) errors.name = 'Please enter your full name.';
    if (!personal.email.trim()) errors.email = 'Please enter your email.';
    else if (!isValidEmail(personal.email)) errors.email = 'Please enter a valid email address.';
    if (personal.phone.trim() && !isValidPhone(personal.phone)) errors.phone = 'Phone number must be 10 digits.';
    if (personal.dateOfBirth && personal.dateOfBirth > getTodayString()) {
      errors.dateOfBirth = 'Date of birth cannot be in the future.';
    }
    if (personal.about.length > 400) errors.about = 'Please keep this under 400 characters.';
    return errors;
  };

  const handleSavePersonal = (event) => {
    event.preventDefault();
    const errors = validatePersonal();
    setPersonalErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const phone = personal.phone.replace(/\s+/g, '');
    const accountResult = updateCurrentUser({ name: personal.name, email: personal.email, phone });
    if (!accountResult.success) {
      setPersonalErrors({ email: accountResult.error });
      toast.error(accountResult.error);
      return;
    }

    const updated = saveProfile({
      ...getProfile(user.id),
      phone,
      dateOfBirth: personal.dateOfBirth,
      gender: personal.gender,
      institution: personal.institution.trim(),
      educationLevel: personal.educationLevel,
      city: personal.city.trim(),
      about: personal.about.trim(),
      careerGoal: personal.careerGoal,
    });
    setSaved(updated);
    toast.success('Personal details saved.');
  };

  // ---------- Academic marks ----------

  const handleMarkChange = (subjectId, value) => {
    setMarks((current) => ({ ...current, [subjectId]: value }));
    setMarksErrors((current) => ({ ...current, [subjectId]: '' }));
  };

  // Marks the student has typed that are valid numbers (used for the live average).
  const enteredValues = SUBJECTS.map((subject) => marks[subject.id])
    .filter((value) => value.trim() !== '' && Number.isFinite(Number(value)))
    .map(Number)
    .filter((value) => value >= 0 && value <= 100);
  const average = enteredValues.length
    ? Math.round((enteredValues.reduce((sum, value) => sum + value, 0) / enteredValues.length) * 10) / 10
    : null;

  const handleSaveMarks = (event) => {
    event.preventDefault();
    const errors = {};
    const cleaned = {};

    SUBJECTS.forEach((subject) => {
      const raw = marks[subject.id].trim();
      if (raw === '') return; // blank is allowed
      const value = Number(raw);
      if (!Number.isFinite(value)) errors[subject.id] = 'Enter a number.';
      else if (value < 0 || value > 100) errors[subject.id] = 'Must be between 0 and 100.';
      else cleaned[subject.id] = Math.round(value * 100) / 100;
    });

    setMarksErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const updated = saveProfile({ ...getProfile(user.id), marks: cleaned });
    setSaved(updated);
    setMarks(marksToText(cleaned));
    toast.success('Academic marks saved.');
  };

  // ---------- Interests and skills ----------

  const toggleItem = (list, setList) => (id) =>
    setList(list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);

  const handleSaveInterests = () => {
    const updated = saveProfile({ ...getProfile(user.id), interests, skills });
    setSaved(updated);
    toast.success('Interests and skills saved.');
  };

  // ---------- Password ----------

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;
    setPasswords((current) => ({ ...current, [name]: value }));
    setPasswordErrors((current) => ({ ...current, [name]: '' }));
  };

  const handleSavePassword = (event) => {
    event.preventDefault();
    const errors = {};
    if (!passwords.current) errors.current = 'Please enter your current password.';
    if (!passwords.next) errors.next = 'Please enter a new password.';
    else if (passwords.next.length < MIN_PASSWORD_LENGTH) {
      errors.next = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (!passwords.confirm) errors.confirm = 'Please confirm the new password.';
    else if (passwords.confirm !== passwords.next) errors.confirm = 'Passwords do not match.';
    setPasswordErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const result = changePassword(passwords.current, passwords.next);
    if (!result.success) {
      setPasswordErrors({ current: result.error });
      return;
    }
    setPasswords({ current: '', next: '', confirm: '' });
    toast.success('Password changed.');
  };

  return (
    <div>
      <PageHeader
        title="My Profile"
        subtitle="Keep your details up to date. Your marks, interests and skills feed directly into your career recommendations."
      />

      {/* ---------- Summary ---------- */}
      <Card className="mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Avatar name={user.name} size="lg" />
          <div style={{ flex: 1, minWidth: 220 }}>
            <h3 className="mb-0">{user.name}</h3>
            <div className="text-muted text-small">{user.email}</div>
            {saved.updatedAt && (
              <div className="text-faint text-small">Profile last saved {formatDateTime(saved.updatedAt)}</div>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 240 }}>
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
      </Card>

      <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {/* ---------- Tab 1: Personal details ---------- */}
      {activeTab === 'personal' && (
        <Card title="Personal details" subtitle="Your name, email and phone are also used for your account.">
          <form onSubmit={handleSavePersonal} noValidate>
            <div className="form-row">
              <Input
                label="Full name"
                name="name"
                value={personal.name}
                onChange={handlePersonalChange}
                error={personalErrors.name}
                required
              />
              <Input
                label="Email"
                name="email"
                type="email"
                value={personal.email}
                onChange={handlePersonalChange}
                error={personalErrors.email}
                required
              />
            </div>
            <div className="form-row">
              <Input
                label="Phone number"
                name="phone"
                type="tel"
                placeholder="10 digits"
                value={personal.phone}
                onChange={handlePersonalChange}
                error={personalErrors.phone}
              />
              <Input
                label="Date of birth"
                name="dateOfBirth"
                type="date"
                max={getTodayString()}
                value={personal.dateOfBirth}
                onChange={handlePersonalChange}
                error={personalErrors.dateOfBirth}
              />
            </div>
            <div className="form-row">
              <Select
                label="Gender"
                name="gender"
                placeholder="Select gender"
                options={GENDER_OPTIONS}
                value={personal.gender}
                onChange={handlePersonalChange}
              />
              <Select
                label="Education level"
                name="educationLevel"
                placeholder="Select level"
                options={EDUCATION_LEVELS}
                value={personal.educationLevel}
                onChange={handlePersonalChange}
              />
            </div>
            <div className="form-row">
              <Input
                label="School / college"
                name="institution"
                placeholder="Name of your institution"
                value={personal.institution}
                onChange={handlePersonalChange}
              />
              <Input
                label="City"
                name="city"
                value={personal.city}
                onChange={handlePersonalChange}
              />
            </div>
            <Select
              label="Career goal (optional)"
              name="careerGoal"
              placeholder="Not decided yet"
              options={careers.map((career) => ({ value: career.id, label: career.title }))}
              value={personal.careerGoal}
              onChange={handlePersonalChange}
              hint="Your counsellor can see this. It does not change your recommendations."
            />
            <Textarea
              label="About you"
              name="about"
              placeholder="A few lines about your strengths, hobbies and what you enjoy."
              value={personal.about}
              onChange={handlePersonalChange}
              error={personalErrors.about}
              hint={`${personal.about.length}/400 characters`}
            />
            <div className="form-actions">
              <Button type="submit" icon={Save}>
                Save personal details
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* ---------- Tab 2: Academic marks ---------- */}
      {activeTab === 'marks' && (
        <Card
          title="Academic marks"
          subtitle="Enter your latest percentage (0 to 100) for each subject. Leave a subject blank if it does not apply to you."
        >
          <form onSubmit={handleSaveMarks} noValidate>
            <div className="form-row-3">
              {SUBJECTS.map((subject) => (
                <Input
                  key={subject.id}
                  label={subject.label}
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0 - 100"
                  value={marks[subject.id]}
                  onChange={(event) => handleMarkChange(subject.id, event.target.value)}
                  error={marksErrors[subject.id]}
                />
              ))}
            </div>
            <Alert variant="info">
              {average === null
                ? 'Enter at least three subjects to complete this step.'
                : `Average of the ${enteredValues.length} subject${enteredValues.length === 1 ? '' : 's'} entered: ${average}%.`}
            </Alert>
            <div className="form-actions">
              <Button type="submit" icon={Save}>
                Save marks
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* ---------- Tab 3: Interests and skills ---------- */}
      {activeTab === 'interests' && (
        <div className="flex flex-col gap-2">
          <Card
            title="Interests"
            subtitle={`Pick the areas you enjoy. Selected: ${interests.length}`}
          >
            <ChipGroup options={INTERESTS} selected={interests} onToggle={toggleItem(interests, setInterests)} />
          </Card>
          <Card title="Skills" subtitle={`Pick the skills you already have. Selected: ${skills.length}`}>
            <ChipGroup options={SKILLS} selected={skills} onToggle={toggleItem(skills, setSkills)} />
          </Card>
          <div className="form-actions" style={{ marginTop: 0 }}>
            <Button icon={Save} onClick={handleSaveInterests}>
              Save interests & skills
            </Button>
          </div>
        </div>
      )}

      {/* ---------- Tab 4: Account ---------- */}
      {activeTab === 'account' && (
        <Card title="Change password" subtitle="Demonstration app: passwords are stored in plain text in this browser.">
          <form onSubmit={handleSavePassword} noValidate style={{ maxWidth: 420 }}>
            <Input
              label="Current password"
              name="current"
              type="password"
              autoComplete="current-password"
              value={passwords.current}
              onChange={handlePasswordChange}
              error={passwordErrors.current}
              required
            />
            <Input
              label="New password"
              name="next"
              type="password"
              autoComplete="new-password"
              value={passwords.next}
              onChange={handlePasswordChange}
              error={passwordErrors.next}
              hint={`At least ${MIN_PASSWORD_LENGTH} characters`}
              required
            />
            <Input
              label="Confirm new password"
              name="confirm"
              type="password"
              autoComplete="new-password"
              value={passwords.confirm}
              onChange={handlePasswordChange}
              error={passwordErrors.confirm}
              required
            />
            <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
              <Button type="submit" icon={KeyRound}>
                Change password
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}