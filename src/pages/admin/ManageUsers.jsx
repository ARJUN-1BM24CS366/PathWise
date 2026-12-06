// src/pages/admin/ManageUsers.jsx
// ---------------------------------------------------------------------------
// Admin "Manage Users" page (route "/admin/users") with two tabs:
//   Students    - add, edit, activate/deactivate, delete
//   Counsellors - the same, plus professional details and available days
//
// All changes go through storage.js. Deleting a user uses deleteUser(), which
// also removes everything linked to that user (profile, results,
// appointments, sessions, notes, notifications, progress).
//
// DEMONSTRATION ONLY: passwords are stored in plain text in localStorage.
// ---------------------------------------------------------------------------

import { useMemo, useState } from 'react';
import {
  GraduationCap,
  Users,
  Plus,
  Pencil,
  Trash2,
  UserX,
  UserCheck,
  Save,
} from 'lucide-react';
import { isValidEmail, isValidPhone, MIN_PASSWORD_LENGTH } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  getUsersByRole,
  getUserByEmail,
  addUser,
  updateUser,
  deleteUser,
  getAppointments,
  getProfile,
  getLatestResult,
  saveProfile,
  createEmptyProfile,
  addNotification,
} from '../../services/storage';
import {
  PageHeader,
  Card,
  Tabs,
  Button,
  Badge,
  Avatar,
  TagList,
  SearchInput,
  Select,
  DataTable,
  Modal,
  Input,
  Textarea,
  ChipGroup,
  ConfirmDialog,
} from '../../components/ui';

const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_OPTIONS = WEEK_DAYS.map((day) => ({ id: day, label: day }));

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  specialization: '',
  qualification: '',
  experienceYears: '',
  bio: '',
  availableDays: [],
};

// Reads all students and counsellors with the summary values shown in the tables.
const loadUsers = () => {
  const appointments = getAppointments();
  const withCounts = (user) => ({
    ...user,
    appointmentCount: appointments.filter(
      (item) => item.studentId === user.id || item.counsellorId === user.id
    ).length,
  });

  const students = getUsersByRole('student').map((student) => ({
    ...withCounts(student),
    profile: getProfile(student.id),
    hasResult: Boolean(getLatestResult(student.id)),
  }));
  const counsellors = getUsersByRole('counsellor').map(withCounts);
  return { students, counsellors };
};

const matchesSearch = (search, fields) => {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return fields.some((field) => String(field || '').toLowerCase().includes(query));
};

export default function ManageUsers() {
  const toast = useToast();

  const [data, setData] = useState(() => loadUsers());
  const [tab, setTab] = useState('students');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Add/edit window: { mode: 'add' | 'edit', role, user }
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const refresh = () => setData(loadUsers());

  const isStudentTab = tab === 'students';
  const roleLabel = isStudentTab ? 'student' : 'counsellor';

  // ---------- Add / edit ----------

  const openAdd = () => {
    setDialog({ mode: 'add', role: roleLabel, user: null });
    setForm(EMPTY_FORM);
    setErrors({});
  };

  const openEdit = (user) => {
    setDialog({ mode: 'edit', role: user.role, user });
    setForm({
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      password: '',
      specialization: user.specialization || '',
      qualification: user.qualification || '',
      experienceYears: user.experienceYears !== undefined ? String(user.experienceYears) : '',
      bio: user.bio || '',
      availableDays: user.availableDays || [],
    });
    setErrors({});
  };

  const closeDialog = () => setDialog(null);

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
    const isCounsellor = dialog.role === 'counsellor';

    if (form.name.trim().length < 2) newErrors.name = 'Please enter the full name.';

    if (!form.email.trim()) newErrors.email = 'Please enter an email.';
    else if (!isValidEmail(form.email)) newErrors.email = 'Please enter a valid email address.';
    else {
      const owner = getUserByEmail(form.email);
      if (owner && (!dialog.user || owner.id !== dialog.user.id)) {
        newErrors.email = 'That email is already used by another account.';
      }
    }

    if (form.phone.trim() && !isValidPhone(form.phone)) newErrors.phone = 'Phone number must be 10 digits.';

    if (dialog.mode === 'add') {
      if (!form.password) newErrors.password = 'Please set a password.';
      else if (form.password.length < MIN_PASSWORD_LENGTH) {
        newErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
      }
    } else if (form.password && form.password.length < MIN_PASSWORD_LENGTH) {
      newErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }

    if (isCounsellor) {
      if (form.specialization.trim().length < 3) newErrors.specialization = 'Please enter a specialization.';
      const years = Number(form.experienceYears);
      if (form.experienceYears.trim() === '' || !Number.isFinite(years) || years < 0 || years > 60) {
        newErrors.experienceYears = 'Enter years of experience (0 to 60).';
      }
      if (form.bio.length > 500) newErrors.bio = 'Please keep the bio under 500 characters.';
      if (form.availableDays.length === 0) newErrors.availableDays = 'Choose at least one available day.';
    }
    return newErrors;
  };

  const handleSave = (event) => {
    if (event) event.preventDefault();
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const isCounsellor = dialog.role === 'counsellor';
    const base = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.replace(/\s+/g, ''),
    };
    const counsellorFields = isCounsellor
      ? {
          specialization: form.specialization.trim(),
          qualification: form.qualification.trim(),
          experienceYears: Math.round(Number(form.experienceYears)),
          bio: form.bio.trim(),
          availableDays: WEEK_DAYS.filter((day) => form.availableDays.includes(day)),
        }
      : {};

    if (dialog.mode === 'add') {
      const created = addUser({
        ...base,
        ...counsellorFields,
        password: form.password,
        role: dialog.role,
        status: 'active',
      });
      if (dialog.role === 'student') {
        saveProfile(createEmptyProfile(created.id, base.phone));
        addNotification(
          created.id,
          'Welcome to PathWise! Complete your profile and take the assessment to get career recommendations.',
          'success'
        );
      }
      toast.success(`${created.name} was added as a ${dialog.role}.`);
    } else {
      const changes = { ...base, ...counsellorFields };
      if (form.password) changes.password = form.password;
      updateUser(dialog.user.id, changes);
      toast.success(`${base.name} was updated.`);
    }

    closeDialog();
    refresh();
  };

  // ---------- Activate / deactivate ----------

  const setStatus = (user, status) => {
    updateUser(user.id, { status });
    toast.success(`${user.name} is now ${status === 'active' ? 'active' : 'inactive'}.`);
    refresh();
  };

  const handleToggleStatus = (user) => {
    if (user.status === 'active') setDeactivateTarget(user);
    else setStatus(user, 'active');
  };

  const confirmDeactivate = () => {
    setStatus(deactivateTarget, 'inactive');
    setDeactivateTarget(null);
  };

  // ---------- Delete ----------

  const confirmDelete = () => {
    deleteUser(deleteTarget.id);
    toast.success(`${deleteTarget.name} and all linked records were deleted.`);
    setDeleteTarget(null);
    refresh();
  };

  // ---------- Table data ----------

  const sourceRows = isStudentTab ? data.students : data.counsellors;
  const rows = sourceRows.filter(
    (user) =>
      (statusFilter === '' || user.status === statusFilter) &&
      matchesSearch(
        search,
        isStudentTab
          ? [user.name, user.email, user.profile.institution, user.profile.city]
          : [user.name, user.email, user.specialization]
      )
  );

  const nameColumn = {
    key: 'name',
    header: isStudentTab ? 'Student' : 'Counsellor',
    render: (row) => (
      <div className="flex items-center gap-1">
        <Avatar name={row.name} />
        <div>
          <div className="fw-600">{row.name}</div>
          <div className="text-small text-muted">{row.email}</div>
        </div>
      </div>
    ),
  };

  const statusColumn = {
    key: 'status',
    header: 'Status',
    render: (row) => (
      <Badge variant={row.status === 'active' ? 'success' : 'neutral'}>
        {row.status === 'active' ? 'Active' : 'Inactive'}
      </Badge>
    ),
  };

  const actionsColumn = {
    key: 'actions',
    header: 'Actions',
    render: (row) => (
      <div className="table-actions">
        <Button variant="secondary" size="sm" icon={Pencil} onClick={() => openEdit(row)}>
          Edit
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={row.status === 'active' ? UserX : UserCheck}
          onClick={() => handleToggleStatus(row)}
        >
          {row.status === 'active' ? 'Deactivate' : 'Activate'}
        </Button>
        <Button variant="danger" size="sm" icon={Trash2} onClick={() => setDeleteTarget(row)}>
          Delete
        </Button>
      </div>
    ),
  };

  const studentColumns = [
    nameColumn,
    {
      key: 'education',
      header: 'Education',
      render: (row) => (
        <div>
          {row.profile.educationLevel || '-'}
          <div className="text-small text-muted">{row.profile.institution || ''}</div>
        </div>
      ),
    },
    {
      key: 'assessment',
      header: 'Assessment',
      render: (row) =>
        row.hasResult ? <Badge variant="success">Completed</Badge> : <Badge variant="neutral">Not taken</Badge>,
    },
    { key: 'appointmentCount', header: 'Appointments' },
    statusColumn,
    actionsColumn,
  ];

  const counsellorColumns = [
    nameColumn,
    {
      key: 'specialization',
      header: 'Specialization',
      render: (row) => (
        <div>
          {row.specialization || '-'}
          <div className="text-small text-muted">
            {row.experienceYears !== undefined ? `${row.experienceYears} years experience` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'days',
      header: 'Available days',
      render: (row) =>
        row.availableDays && row.availableDays.length > 0 ? (
          <TagList items={row.availableDays.map((day) => day.slice(0, 3))} />
        ) : (
          <span className="text-small text-faint">Any day</span>
        ),
    },
    { key: 'appointmentCount', header: 'Appointments' },
    statusColumn,
    actionsColumn,
  ];

  const tabs = [
    { id: 'students', label: 'Students', icon: GraduationCap, count: data.students.length },
    { id: 'counsellors', label: 'Counsellors', icon: Users, count: data.counsellors.length },
  ];

  const isCounsellorDialog = dialog && dialog.role === 'counsellor';
  const dialogTitle = dialog
    ? `${dialog.mode === 'add' ? 'Add' : 'Edit'} ${dialog.role}`
    : '';

  return (
    <div>
      <PageHeader
        title="Manage Users"
        subtitle="Add, edit, deactivate or remove student and counsellor accounts."
        actions={
          <Button icon={Plus} onClick={openAdd}>
            Add {roleLabel}
          </Button>
        }
      />

      <Tabs
        tabs={tabs}
        active={tab}
        onChange={(id) => {
          setTab(id);
          setSearch('');
          setStatusFilter('');
        }}
      />

      <Card
        padded={false}
        title={`${isStudentTab ? 'Students' : 'Counsellors'} (${rows.length})`}
        actions={
          <div className="flex gap-1 flex-wrap items-center">
            <SearchInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${roleLabel}s...`}
            />
            <div style={{ minWidth: 150 }}>
              <Select
                aria-label="Filter by status"
                placeholder="All statuses"
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                ]}
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              />
            </div>
          </div>
        }
      >
        <DataTable
          columns={isStudentTab ? studentColumns : counsellorColumns}
          rows={rows}
          emptyIcon={isStudentTab ? GraduationCap : Users}
          emptyTitle={`No ${roleLabel}s found`}
          emptyMessage={
            search || statusFilter ? 'Try a different search or filter.' : `Add a ${roleLabel} to get started.`
          }
        />
      </Card>

      {/* ---------- Add / edit window ---------- */}
      <Modal
        isOpen={Boolean(dialog)}
        onClose={closeDialog}
        title={dialogTitle}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeDialog}>
              Cancel
            </Button>
            <Button icon={Save} onClick={handleSave}>
              {dialog && dialog.mode === 'add' ? `Add ${dialog.role}` : 'Save changes'}
            </Button>
          </>
        }
      >
        {dialog && (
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
                placeholder="10 digits (optional)"
                value={form.phone}
                onChange={handleChange}
                error={errors.phone}
              />
              <Input
                label={dialog.mode === 'add' ? 'Password' : 'Reset password (optional)'}
                name="password"
                type="text"
                autoComplete="off"
                placeholder={
                  dialog.mode === 'add' ? `At least ${MIN_PASSWORD_LENGTH} characters` : 'Leave blank to keep the current password'
                }
                value={form.password}
                onChange={handleChange}
                error={errors.password}
                hint="Demonstration app: passwords are stored in plain text."
                required={dialog.mode === 'add'}
              />
            </div>

            {isCounsellorDialog && (
              <>
                <div className="form-row">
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
                  label="Qualification"
                  name="qualification"
                  placeholder="For example: M.A. in Counselling Psychology"
                  value={form.qualification}
                  onChange={handleChange}
                />
                <Textarea
                  label="Bio"
                  name="bio"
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
                    <div className="form-hint">Students can only book on these weekdays.</div>
                  )}
                </div>
              </>
            )}
          </form>
        )}
      </Modal>

      {/* ---------- Deactivate confirmation ---------- */}
      <ConfirmDialog
        isOpen={Boolean(deactivateTarget)}
        title="Deactivate this account?"
        message={
          deactivateTarget
            ? `${deactivateTarget.name} will no longer be able to log in${
                deactivateTarget.role === 'counsellor' ? ' and will not appear in the student booking list' : ''
              }. Their data is kept and you can activate the account again at any time.`
            : ''
        }
        confirmLabel="Deactivate"
        confirmVariant="primary"
        onConfirm={confirmDeactivate}
        onCancel={() => setDeactivateTarget(null)}
      />

      {/* ---------- Delete confirmation ---------- */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete this user permanently?"
        message={
          deleteTarget
            ? `${deleteTarget.name} will be deleted together with their profile, assessment results, notes, notifications and progress, and ${deleteTarget.appointmentCount} appointment${
                deleteTarget.appointmentCount === 1 ? '' : 's'
              }. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete permanently"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}