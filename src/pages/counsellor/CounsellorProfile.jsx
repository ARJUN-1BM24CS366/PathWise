// src/pages/counsellor/CounsellorProfile.jsx
// ---------------------------------------------------------------------------
// Counsellor profile page (route "/counsellor/profile") with two tabs:
//   Profile  - professional details students see when booking
//   Account  - change password
//
// Saves go through updateCurrentUser() / changePassword() from AuthContext.
// The "available days" chosen here are enforced by the student booking form
// (services/appointments.js -> isCounsellorAvailableOn).
// ---------------------------------------------------------------------------

import { useState } from 'react';
import { UserCircle, KeyRound, Save } from 'lucide-react';
import { useAuth, isValidEmail, isValidPhone, MIN_PASSWORD_LENGTH } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader, Card, Tabs, Input, Textarea, ChipGroup, Button, Avatar, TagList } from '../../components/ui';

const TABS = [
  { id: 'profile', label: 'Professional Profile', icon: UserCircle },
  { id: 'account', label: 'Account', icon: KeyRound },
];

// Monday-first order for display and saving.
const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_OPTIONS = WEEK_DAYS.map((day) => ({ id: day, label: day }));

export default function CounsellorProfile() {
  const { user, updateCurrentUser, changePassword } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('profile');
  const [form, setForm] = useState(() => ({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    specialization: user.specialization || '',
    qualification: user.qualification || '',
    experienceYears: user.experienceYears !== undefined ? String(user.experienceYears) : '',
    bio: user.bio || '',
    availableDays: user.availableDays || [],
  }));
  const [errors, setErrors] = useState({});
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [passwordErrors, setPasswordErrors] = useState({});

  // ---------- Profile form ----------

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  };

  const toggleDay = (day) => {
    setForm((current) => ({
      ...current,
      availableDays: current.availableDays.includes(day)
        ? current.availableDays.filter((item) => item !== day)
        : [...current.availableDays, day],
    }));
    setErrors((current) => ({ ...current, availableDays: '' }));
  };

  const validate = () => {
    const newErrors = {};
    if (form.name.trim().length < 2) newErrors.name = 'Please enter your full name.';
    if (!form.email.trim()) newErrors.email = 'Please enter your email.';
    else if (!isValidEmail(form.email)) newErrors.email = 'Please enter a valid email address.';
    if (form.phone.trim() && !isValidPhone(form.phone)) newErrors.phone = 'Phone number must be 10 digits.';
    if (form.specialization.trim().length < 3) newErrors.specialization = 'Please enter your specialization.';

    const years = Number(form.experienceYears);
    if (form.experienceYears.trim() === '' || !Number.isFinite(years) || years < 0 || years > 60) {
      newErrors.experienceYears = 'Enter your years of experience (0 to 60).';
    }
    if (form.bio.length > 500) newErrors.bio = 'Please keep your bio under 500 characters.';
    if (form.availableDays.length === 0) newErrors.availableDays = 'Choose at least one day you are available.';
    return newErrors;
  };

  const handleSave = (event) => {
    event.preventDefault();
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const result = updateCurrentUser({
      name: form.name,
      email: form.email,
      phone: form.phone,
      specialization: form.specialization.trim(),
      qualification: form.qualification.trim(),
      experienceYears: Math.round(Number(form.experienceYears)),
      bio: form.bio.trim(),
      availableDays: WEEK_DAYS.filter((day) => form.availableDays.includes(day)),
    });

    if (!result.success) {
      if (result.error.toLowerCase().includes('email')) setErrors({ email: result.error });
      toast.error(result.error);
      return;
    }
    toast.success('Profile saved. Students will see the updated details.');
  };

  // ---------- Password ----------

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;
    setPasswords((current) => ({ ...current, [name]: value }));
    setPasswordErrors((current) => ({ ...current, [name]: '' }));
  };

  const handleSavePassword = (event) => {
    event.preventDefault();
    const newErrors = {};
    if (!passwords.current) newErrors.current = 'Please enter your current password.';
    if (!passwords.next) newErrors.next = 'Please enter a new password.';
    else if (passwords.next.length < MIN_PASSWORD_LENGTH) {
      newErrors.next = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (!passwords.confirm) newErrors.confirm = 'Please confirm the new password.';
    else if (passwords.confirm !== passwords.next) newErrors.confirm = 'Passwords do not match.';
    setPasswordErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const result = changePassword(passwords.current, passwords.next);
    if (!result.success) {
      setPasswordErrors({ current: result.error });
      return;
    }
    setPasswords({ current: '', next: '', confirm: '' });
    toast.success('Password changed.');
  };

  const previewDays = WEEK_DAYS.filter((day) => form.availableDays.includes(day));

  return (
    <div>
      <PageHeader
        title="My Profile"
        subtitle="Students see these details when they choose a counsellor to book."
      />

      <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {/* ---------- Professional profile ---------- */}
      {activeTab === 'profile' && (
        <div className="two-col">
          <Card title="Professional details">
            <form onSubmit={handleSave} noValidate>
              <div className="form-row">
                <Input
                  label="Full name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  error={errors.name}
                  required
                />
                <Input
                  label="Email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  error={errors.email}
                  required
                />
              </div>
              <div className="form-row">
                <Input
                  label="Phone number"
                  name="phone"
                  type="tel"
                  placeholder="10 digits"
                  value={form.phone}
                  onChange={handleChange}
                  error={errors.phone}
                />
                <Input
                  label="Years of experience"
                  name="experienceYears"
                  type="number"
                  min="0"
                  max="60"
                  value={form.experienceYears}
                  onChange={handleChange}
                  error={errors.experienceYears}
                  required
                />
              </div>
              <Input
                label="Specialization"
                name="specialization"
                placeholder="For example: Engineering & Technology Careers"
                value={form.specialization}
                onChange={handleChange}
                error={errors.specialization}
                required
              />
              <Input
                label="Qualification"
                name="qualification"
                placeholder="For example: M.A. in Counselling Psychology"
                value={form.qualification}
                onChange={handleChange}
              />
              <Textarea
                label="Bio"
                name="bio"
                placeholder="Describe how you help students."
                value={form.bio}
                onChange={handleChange}
                error={errors.bio}
                hint={`${form.bio.length}/500 characters`}
              />

              <div className="form-group">
                <div className="form-label">
                  Available days<span className="required">*</span>
                </div>
                <ChipGroup options={DAY_OPTIONS} selected={form.availableDays} onToggle={toggleDay} />
                {errors.availableDays ? (
                  <div className="form-error">{errors.availableDays}</div>
                ) : (
                  <div className="form-hint">Students can only book you on these weekdays.</div>
                )}
              </div>

              <div className="form-actions">
                <Button type="submit" icon={Save}>
                  Save profile
                </Button>
              </div>
            </form>
          </Card>

          <Card title="How students see you" subtitle="Updates as you type">
            <div className="flex items-center gap-2 mb-1">
              <Avatar name={form.name} size="lg" />
              <div>
                <h3 className="mb-0">{form.name || 'Your name'}</h3>
                <div className="text-small text-muted">{form.specialization || 'Your specialization'}</div>
              </div>
            </div>
            <div className="text-small mb-1">
              <div>
                <span className="fw-600">Qualification:</span> {form.qualification || '-'}
              </div>
              <div>
                <span className="fw-600">Experience:</span>{' '}
                {form.experienceYears.trim() !== '' ? `${form.experienceYears} years` : '-'}
              </div>
            </div>
            <p className="text-muted text-small">{form.bio || 'Your bio will appear here.'}</p>
            <div className="career-section-title" style={{ marginTop: 0 }}>
              Available days
            </div>
            {previewDays.length > 0 ? (
              <TagList items={previewDays} />
            ) : (
              <span className="text-small text-faint">No days selected</span>
            )}
          </Card>
        </div>
      )}

      {/* ---------- Account ---------- */}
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