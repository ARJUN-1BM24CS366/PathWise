// src/pages/student/Appointments.jsx
// ---------------------------------------------------------------------------
// Student counselling page (route "/student/appointments") with three tabs:
//   Counsellors          - counsellor profiles + "Book" button
//   My Appointments      - status tracking, details, cancel
//   Counselling History  - completed sessions, summaries and shared notes
//
// Booking and cancelling go through services/appointments.js
// (bookAppointment / changeStatus), which enforce the lifecycle rules.
// The page re-reads localStorage every few seconds so status changes made
// by a counsellor show up without a reload.
// ---------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';
import { CalendarPlus, Users, History, Eye, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getUsersByRole, getUserById, getSessions, getNotesForStudent } from '../../services/storage';
import {
  APPOINTMENT_STATUSES,
  STATUS_VARIANTS,
  DAY_NAMES,
  bookAppointment,
  changeStatus,
  getAppointmentsForStudent,
  getAvailableActions,
  isSlotTaken,
  isCounsellorAvailableOn,
  formatDate,
  formatDateTime,
  getTodayString,
} from '../../services/appointments';
import { TIME_SLOTS, COUNSELLING_MODES } from '../../data/demoData';
import {
  PageHeader,
  Card,
  Tabs,
  Button,
  Badge,
  Avatar,
  TagList,
  Input,
  Select,
  Textarea,
  Modal,
  ConfirmDialog,
  EmptyState,
  DataTable,
  Timeline,
  InfoGrid,
  InfoItem,
  Alert,
} from '../../components/ui';

const EMPTY_FORM = { counsellorId: '', date: '', timeSlot: '', mode: '', topic: '', message: '' };

// Reads everything this page needs for one student.
const loadData = (studentId) => {
  const appointments = getAppointmentsForStudent(studentId);
  const sessions = getSessions()
    .filter((session) => session.studentId === studentId && session.status === 'Completed')
    .sort((a, b) => new Date(b.endedAt || b.startedAt) - new Date(a.endedAt || a.startedAt));
  const notes = getNotesForStudent(studentId).filter((note) => note.visibleToStudent);
  return { appointments, sessions, notes };
};

export default function Appointments() {
  const { user } = useAuth();
  const toast = useToast();

  const counsellors = useMemo(
    () => getUsersByRole('counsellor').filter((counsellor) => counsellor.status === 'active'),
    []
  );

  const [data, setData] = useState(() => loadData(user.id));
  const [activeTab, setActiveTab] = useState('counsellors');
  const [statusFilter, setStatusFilter] = useState('');

  const [bookingOpen, setBookingOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [bookingError, setBookingError] = useState('');

  const [selectedId, setSelectedId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const refresh = () => setData(loadData(user.id));

  // Keep the list up to date while the page is open.
  useEffect(() => {
    const timerId = setInterval(() => setData(loadData(user.id)), 4000);
    return () => clearInterval(timerId);
  }, [user.id]);

  // ---------- Booking form ----------

  const selectedCounsellor = counsellors.find((counsellor) => counsellor.id === form.counsellorId) || null;

  // Live message when the chosen date is a day the counsellor does not work.
  const liveDateError =
    form.date &&
    form.date >= getTodayString() &&
    selectedCounsellor &&
    !isCounsellorAvailableOn(selectedCounsellor, form.date)
      ? `${selectedCounsellor.name} is not available on ${DAY_NAMES[new Date(`${form.date}T00:00:00`).getDay()]}s.`
      : '';

  // Time slots that are still free for this counsellor on this date.
  const availableSlots =
    form.counsellorId && form.date && form.date >= getTodayString() && !liveDateError
      ? TIME_SLOTS.filter((slot) => !isSlotTaken(form.counsellorId, form.date, slot))
      : TIME_SLOTS;

  const openBooking = (counsellorId = '') => {
    setForm({ ...EMPTY_FORM, counsellorId });
    setErrors({});
    setBookingError('');
    setBookingOpen(true);
  };

  const closeBooking = () => setBookingOpen(false);

  const handleBookingChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => {
      const next = { ...current, [name]: value };
      // A different counsellor or date means the chosen slot may no longer be free.
      if (name === 'counsellorId' || name === 'date') next.timeSlot = '';
      return next;
    });
    setErrors((current) => ({ ...current, [name]: '' }));
    setBookingError('');
  };

  const validateBooking = () => {
    const newErrors = {};
    if (!form.counsellorId) newErrors.counsellorId = 'Please choose a counsellor.';
    if (!form.date) newErrors.date = 'Please choose a date.';
    else if (form.date < getTodayString()) newErrors.date = 'The date cannot be in the past.';
    else if (liveDateError) newErrors.date = liveDateError;
    if (!form.timeSlot) newErrors.timeSlot = 'Please choose a time slot.';
    if (!form.mode) newErrors.mode = 'Please choose a mode.';
    if (form.topic.trim().length < 5) newErrors.topic = 'Please enter a topic (at least 5 characters).';
    return newErrors;
  };

  const handleBook = () => {
    const newErrors = validateBooking();
    setErrors(newErrors);
    setBookingError('');
    if (Object.keys(newErrors).length > 0) return;

    const result = bookAppointment({ studentId: user.id, ...form });
    if (!result.success) {
      setBookingError(result.error);
      return;
    }

    toast.success('Appointment requested. You will be notified when your counsellor responds.');
    closeBooking();
    refresh();
    setStatusFilter('');
    setActiveTab('appointments');
  };

  // ---------- Cancelling ----------

  const canCancel = (appointment) =>
    getAvailableActions(appointment, 'student').some((action) => action.status === 'Cancelled');

  const handleCancel = () => {
    const result = changeStatus(cancelTarget.id, 'Cancelled', 'student');
    if (result.success) toast.success('Appointment cancelled.');
    else toast.error(result.error);
    setCancelTarget(null);
    refresh();
  };

  // ---------- Derived data ----------

  const { appointments, sessions, notes } = data;
  const visibleAppointments = statusFilter
    ? appointments.filter((appointment) => appointment.status === statusFilter)
    : appointments;
  const selected = appointments.find((appointment) => appointment.id === selectedId) || null;

  const tabs = [
    { id: 'counsellors', label: 'Counsellors', icon: Users, count: counsellors.length },
    { id: 'appointments', label: 'My Appointments', icon: CalendarPlus, count: appointments.length },
    { id: 'history', label: 'Counselling History', icon: History, count: sessions.length },
  ];

  const appointmentColumns = [
    {
      key: 'topic',
      header: 'Topic',
      render: (row) => (
        <div>
          <div className="fw-600">{row.topic}</div>
          <div className="text-small text-muted">{row.counsellorName}</div>
        </div>
      ),
    },
    {
      key: 'when',
      header: 'Date & time',
      render: (row) => (
        <div className="nowrap">
          {formatDate(row.date)}
          <div className="text-small text-muted">{row.timeSlot}</div>
        </div>
      ),
    },
    { key: 'mode', header: 'Mode' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={STATUS_VARIANTS[row.status]}>{row.status}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="table-actions">
          <Button variant="secondary" size="sm" icon={Eye} onClick={() => setSelectedId(row.id)}>
            View
          </Button>
          {canCancel(row) && (
            <Button variant="danger" size="sm" icon={XCircle} onClick={() => setCancelTarget(row)}>
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Counselling"
        subtitle="Meet a counsellor, track your requests and review the guidance you received."
        actions={
          <Button icon={CalendarPlus} onClick={() => openBooking()}>
            Book appointment
          </Button>
        }
      />

      <Tabs tabs={tabs} active={activeTab} onChange={setActiveTab} />

      {/* ---------- Counsellors ---------- */}
      {activeTab === 'counsellors' &&
        (counsellors.length === 0 ? (
          <Card>
            <EmptyState
              icon={Users}
              title="No counsellors available"
              message="There are no active counsellors right now. Please check back later."
            />
          </Card>
        ) : (
          <div className="grid-auto">
            {counsellors.map((counsellor) => (
              <div key={counsellor.id} className="card card-hover card-body flex flex-col">
                <div className="flex items-center gap-2 mb-1">
                  <Avatar name={counsellor.name} size="lg" />
                  <div>
                    <h3 className="mb-0">{counsellor.name}</h3>
                    <div className="text-small text-muted">{counsellor.specialization}</div>
                  </div>
                </div>
                <div className="text-small mb-1">
                  <div>
                    <span className="fw-600">Qualification:</span> {counsellor.qualification || '-'}
                  </div>
                  <div>
                    <span className="fw-600">Experience:</span>{' '}
                    {counsellor.experienceYears ? `${counsellor.experienceYears} years` : '-'}
                  </div>
                </div>
                <p className="text-muted text-small flex-1">{counsellor.bio}</p>
                <div className="career-section-title" style={{ marginTop: 0 }}>
                  Available days
                </div>
                {counsellor.availableDays && counsellor.availableDays.length > 0 ? (
                  <TagList items={counsellor.availableDays} />
                ) : (
                  <span className="text-small text-muted">Any day</span>
                )}
                <Button className="mt-2" icon={CalendarPlus} onClick={() => openBooking(counsellor.id)}>
                  Book appointment
                </Button>
              </div>
            ))}
          </div>
        ))}

      {/* ---------- My appointments ---------- */}
      {activeTab === 'appointments' && (
        <Card
          padded={false}
          title="My appointments"
          subtitle="Newest first. Statuses update automatically."
          actions={
            <div style={{ minWidth: 180 }}>
              <Select
                aria-label="Filter by status"
                placeholder="All statuses"
                options={APPOINTMENT_STATUSES}
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              />
            </div>
          }
        >
          <DataTable
            columns={appointmentColumns}
            rows={visibleAppointments}
            emptyIcon={CalendarPlus}
            emptyTitle={statusFilter ? `No ${statusFilter.toLowerCase()} appointments` : 'No appointments yet'}
            emptyMessage={
              statusFilter
                ? 'Try a different status filter.'
                : 'Book a session with a counsellor to talk about your results and career plans.'
            }
          />
        </Card>
      )}

      {/* ---------- Counselling history ---------- */}
      {activeTab === 'history' &&
        (sessions.length === 0 ? (
          <Card>
            <EmptyState
              icon={History}
              title="No completed sessions yet"
              message="After a counselling session is completed, its summary and any notes your counsellor shares with you will appear here."
            />
          </Card>
        ) : (
          <div className="flex flex-col gap-2">
            {sessions.map((session) => {
              const appointment = appointments.find((item) => item.id === session.appointmentId);
              const counsellor = getUserById(session.counsellorId);
              const sessionNotes = notes.filter((note) => note.sessionId === session.id);
              return (
                <Card
                  key={session.id}
                  title={appointment ? appointment.topic : 'Counselling session'}
                  subtitle={`${counsellor ? counsellor.name : 'Counsellor'} · ${formatDateTime(session.startedAt)}`}
                  actions={<Badge variant="success">Completed</Badge>}
                >
                  <div className="career-section-title" style={{ marginTop: 0 }}>
                    Session summary
                  </div>
                  <p className="mb-0">
                    {session.summary || 'No summary was added for this session.'}
                  </p>

                  <div className="career-section-title">Notes from your counsellor</div>
                  {sessionNotes.length === 0 ? (
                    <p className="text-muted text-small mb-0">
                      Your counsellor has not shared any notes for this session.
                    </p>
                  ) : (
                    sessionNotes.map((note) => (
                      <div key={note.id} className="note-card">
                        <div>{note.content}</div>
                        <div className="note-meta">{formatDateTime(note.createdAt)}</div>
                      </div>
                    ))
                  )}
                </Card>
              );
            })}
          </div>
        ))}

      {/* ---------- Booking window ---------- */}
      <Modal
        isOpen={bookingOpen}
        onClose={closeBooking}
        title="Book a counselling appointment"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeBooking}>
              Cancel
            </Button>
            <Button icon={CalendarPlus} onClick={handleBook}>
              Request appointment
            </Button>
          </>
        }
      >
        {bookingError && (
          <Alert variant="danger" className="mb-2">
            {bookingError}
          </Alert>
        )}
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            handleBook();
          }}
        >
          <Select
            label="Counsellor"
            name="counsellorId"
            placeholder="Choose a counsellor"
            options={counsellors.map((counsellor) => ({
              value: counsellor.id,
              label: `${counsellor.name} (${counsellor.specialization})`,
            }))}
            value={form.counsellorId}
            onChange={handleBookingChange}
            error={errors.counsellorId}
            required
          />
          <div className="form-row">
            <Input
              label="Date"
              name="date"
              type="date"
              min={getTodayString()}
              value={form.date}
              onChange={handleBookingChange}
              error={errors.date || liveDateError}
              hint={
                selectedCounsellor && selectedCounsellor.availableDays && selectedCounsellor.availableDays.length > 0
                  ? `Available on: ${selectedCounsellor.availableDays.join(', ')}`
                  : undefined
              }
              required
            />
            <Select
              label="Time slot"
              name="timeSlot"
              placeholder="Select a time slot"
              options={availableSlots}
              value={form.timeSlot}
              onChange={handleBookingChange}
              error={errors.timeSlot}
              hint={
                availableSlots.length === 0
                  ? 'No free slots on this date. Please choose another day.'
                  : form.counsellorId && form.date
                    ? 'Slots that are already booked are not listed.'
                    : undefined
              }
              required
            />
          </div>
          <Select
            label="Mode"
            name="mode"
            placeholder="Online or in person"
            options={COUNSELLING_MODES}
            value={form.mode}
            onChange={handleBookingChange}
            error={errors.mode}
            required
          />
          <Input
            label="Topic"
            name="topic"
            placeholder="What would you like to discuss?"
            value={form.topic}
            onChange={handleBookingChange}
            error={errors.topic}
            required
          />
          <Textarea
            label="Message (optional)"
            name="message"
            placeholder="Add any details that will help your counsellor prepare."
            value={form.message}
            onChange={handleBookingChange}
          />
        </form>
      </Modal>

      {/* ---------- Appointment details window ---------- */}
      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title="Appointment details"
        size="lg"
        footer={
          <>
            {selected && canCancel(selected) && (
              <Button
                variant="danger"
                icon={XCircle}
                onClick={() => {
                  setCancelTarget(selected);
                  setSelectedId(null);
                }}
              >
                Cancel appointment
              </Button>
            )}
            <Button variant="secondary" onClick={() => setSelectedId(null)}>
              Close
            </Button>
          </>
        }
      >
        {selected && (
          <div>
            <div className="flex items-center gap-1 mb-2">
              <Badge variant={STATUS_VARIANTS[selected.status]}>{selected.status}</Badge>
            </div>
            <InfoGrid>
              <InfoItem label="Counsellor">{selected.counsellorName}</InfoItem>
              <InfoItem label="Specialization">{selected.counsellorSpecialization}</InfoItem>
              <InfoItem label="Date">{formatDate(selected.date)}</InfoItem>
              <InfoItem label="Time">{selected.timeSlot}</InfoItem>
              <InfoItem label="Mode">{selected.mode}</InfoItem>
              <InfoItem label="Requested on">{formatDateTime(selected.createdAt)}</InfoItem>
            </InfoGrid>

            <div className="career-section-title">Topic</div>
            <p className="mb-0">{selected.topic}</p>

            {selected.message && (
              <>
                <div className="career-section-title">Your message</div>
                <p className="mb-0">{selected.message}</p>
              </>
            )}

            {selected.counsellorRemark && (
              <Alert variant={selected.status === 'Rejected' ? 'warning' : 'info'} className="mt-2">
                <strong>Counsellor&apos;s remark:</strong> {selected.counsellorRemark}
              </Alert>
            )}

            <div className="career-section-title">Status history</div>
            <Timeline
              items={(selected.history || []).map((entry) => ({
                title: entry.status,
                time: formatDateTime(entry.at),
                note: `By ${entry.by}`,
              }))}
            />
          </div>
        )}
      </Modal>

      {/* ---------- Cancel confirmation ---------- */}
      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel this appointment?"
        message={
          cancelTarget
            ? `Cancel your appointment with ${cancelTarget.counsellorName} on ${formatDate(cancelTarget.date)} at ${cancelTarget.timeSlot}? This cannot be undone.`
            : ''
        }
        confirmLabel="Cancel appointment"
        cancelLabel="Keep appointment"
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}