// src/services/appointments.js
// ---------------------------------------------------------------------------
// Appointment rules for PathWise: booking, the status lifecycle, side effects
// (sessions, notifications) and read helpers for the pages.
//
// Pages should NEVER edit appointment.status directly. They call
// bookAppointment() and changeStatus(), which enforce the rules below.
// The UML State Diagram (uml/state-diagram.mmd) is drawn from the
// STATUS_TRANSITIONS table in this file.
//
// All localStorage access goes through ./storage.
// ---------------------------------------------------------------------------

import {
  getAppointments,
  getAppointmentById,
  addAppointment,
  updateAppointment,
  getUserById,
  getSessionByAppointmentId,
  addSession,
  updateSession,
  addNotification,
} from './storage';

// ---------- 1. Statuses and lifecycle ----------

export const APPOINTMENT_STATUSES = [
  'Requested',
  'Pending',
  'Approved',
  'Rejected',
  'Scheduled',
  'In Progress',
  'Completed',
  'Cancelled',
];

// Every valid move from one status to the next. A status with an empty list
// is a final state.
export const STATUS_TRANSITIONS = {
  Requested: ['Pending', 'Cancelled'],
  Pending: ['Approved', 'Rejected', 'Cancelled'],
  Approved: ['Scheduled', 'Cancelled'],
  Rejected: [],
  Scheduled: ['In Progress', 'Cancelled'],
  'In Progress': ['Completed'],
  Completed: [],
  Cancelled: [],
};

// Statuses that still "use up" a counsellor's time slot.
const ACTIVE_STATUSES = ['Requested', 'Pending', 'Approved', 'Scheduled', 'In Progress'];

// Which moves each role may perform. (The Admin may perform every valid move.)
const ROLE_ACTIONS = {
  student: {
    Requested: ['Cancelled'],
    Pending: ['Cancelled'],
    Approved: ['Cancelled'],
    Scheduled: ['Cancelled'],
  },
  counsellor: {
    Requested: ['Pending'],
    Pending: ['Approved', 'Rejected'],
    Approved: ['Scheduled', 'Cancelled'],
    Scheduled: ['In Progress', 'Cancelled'],
    'In Progress': ['Completed'],
  },
  admin: STATUS_TRANSITIONS,
};

// Text shown on the action button for each target status.
const ACTION_LABELS = {
  Pending: 'Start Review',
  Approved: 'Approve',
  Rejected: 'Reject',
  Scheduled: 'Schedule Session',
  'In Progress': 'Start Session',
  Completed: 'Mark Completed',
  Cancelled: 'Cancel',
};

// Button style for each target status (see Button variants in ui.jsx).
const ACTION_VARIANTS = {
  Pending: 'secondary',
  Approved: 'success',
  Rejected: 'danger',
  Scheduled: 'primary',
  'In Progress': 'primary',
  Completed: 'success',
  Cancelled: 'danger',
};

// Badge colour for each status (see Badge variants in ui.jsx).
export const STATUS_VARIANTS = {
  Requested: 'info',
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
  Scheduled: 'primary',
  'In Progress': 'warning',
  Completed: 'success',
  Cancelled: 'neutral',
};

// Hex colours for charts (used by the Recharts pie chart on the dashboards).
export const STATUS_CHART_COLORS = {
  Requested: '#38bdf8',
  Pending: '#f59e0b',
  Approved: '#22c55e',
  Rejected: '#ef4444',
  Scheduled: '#6366f1',
  'In Progress': '#a855f7',
  Completed: '#0f766e',
  Cancelled: '#94a3b8',
};

const ROLE_LABELS = { student: 'Student', counsellor: 'Counsellor', admin: 'Admin' };

// True if the lifecycle allows moving from `from` to `to`.
export const canTransition = (from, to) =>
  Boolean(STATUS_TRANSITIONS[from] && STATUS_TRANSITIONS[from].includes(to));

// True if this role is allowed to perform that move.
const isActionAllowed = (from, to, role) =>
  Boolean(ROLE_ACTIONS[role] && ROLE_ACTIONS[role][from] && ROLE_ACTIONS[role][from].includes(to));

// The buttons a role should see for an appointment.
// Returns [{ status, label, variant }, ...] (empty if there is nothing to do).
export const getAvailableActions = (appointment, role) => {
  const allowed = (ROLE_ACTIONS[role] && ROLE_ACTIONS[role][appointment.status]) || [];
  return allowed.map((status) => ({
    status,
    label: ACTION_LABELS[status] || status,
    variant: ACTION_VARIANTS[status] || 'secondary',
  }));
};

// ---------- 2. Date helpers ----------

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Today as 'YYYY-MM-DD' in the user's local time.
export const getTodayString = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

// 'YYYY-MM-DD' -> '14 Mar 2026'
export const formatDate = (dateString) => {
  if (!dateString) return '-';
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

// ISO timestamp -> '14 Mar 2026, 11:00 AM'
export const formatDateTime = (isoString) => {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

// The weekday name ('Monday', ...) of a 'YYYY-MM-DD' string.
const getWeekdayName = (dateString) => DAY_NAMES[new Date(`${dateString}T00:00:00`).getDay()];

// ---------- 3. Availability checks ----------

// True if the counsellor already has an active appointment at this date and time.
export const isSlotTaken = (counsellorId, date, timeSlot, ignoreId = null) =>
  getAppointments().some(
    (item) =>
      item.id !== ignoreId &&
      item.counsellorId === counsellorId &&
      item.date === date &&
      item.timeSlot === timeSlot &&
      ACTIVE_STATUSES.includes(item.status)
  );

// True if the counsellor works on the weekday of `date`.
// A counsellor with no availableDays list is treated as available every day.
export const isCounsellorAvailableOn = (counsellor, date) => {
  if (!counsellor || !Array.isArray(counsellor.availableDays) || counsellor.availableDays.length === 0) {
    return true;
  }
  return counsellor.availableDays.includes(getWeekdayName(date));
};

// ---------- 4. Booking ----------

const fail = (error) => ({ success: false, error });

// Books a new appointment with status "Requested".
// details: { studentId, counsellorId, date, timeSlot, mode, topic, message }
// Returns { success: true, appointment } or { success: false, error }.
export const bookAppointment = (details) => {
  const { studentId, counsellorId, date, timeSlot, mode, topic, message } = details;

  const counsellor = getUserById(counsellorId);
  if (!counsellor || counsellor.role !== 'counsellor' || counsellor.status !== 'active') {
    return fail('Please choose an available counsellor.');
  }
  if (!date) return fail('Please choose a date.');
  if (date < getTodayString()) return fail('The date cannot be in the past.');
  if (!isCounsellorAvailableOn(counsellor, date)) {
    return fail(
      `${counsellor.name} is not available on ${getWeekdayName(date)}s. Available days: ${counsellor.availableDays.join(', ')}.`
    );
  }
  if (!timeSlot) return fail('Please choose a time slot.');
  if (!mode) return fail('Please choose a counselling mode.');
  if (!topic || topic.trim().length < 5) return fail('Please enter a topic (at least 5 characters).');

  if (isSlotTaken(counsellorId, date, timeSlot)) {
    return fail('That time slot is already booked with this counsellor. Please pick another slot.');
  }

  const studentClash = getAppointments().some(
    (item) =>
      item.studentId === studentId &&
      item.date === date &&
      item.timeSlot === timeSlot &&
      ACTIVE_STATUSES.includes(item.status)
  );
  if (studentClash) {
    return fail('You already have an appointment at that date and time.');
  }

  const now = new Date().toISOString();
  const appointment = addAppointment({
    studentId,
    counsellorId,
    date,
    timeSlot,
    mode,
    topic: topic.trim(),
    message: (message || '').trim(),
    status: 'Requested',
    counsellorRemark: '',
    createdAt: now,
    history: [{ status: 'Requested', at: now, by: 'Student' }],
  });

  const student = getUserById(studentId);
  addNotification(
    counsellorId,
    `New appointment request from ${student ? student.name : 'a student'}: ${appointment.topic}`,
    'info'
  );

  return { success: true, appointment };
};

// ---------- 5. Changing status ----------

// Sends the right notification(s) after a status change.
const notifyStatusChange = (appointment, newStatus, actorRole, remark) => {
  const student = getUserById(appointment.studentId);
  const counsellor = getUserById(appointment.counsellorId);
  const studentName = student ? student.name : 'The student';
  const counsellorName = counsellor ? counsellor.name : 'your counsellor';
  const when = `${formatDate(appointment.date)} at ${appointment.timeSlot}`;
  const reason = remark ? ` Reason: ${remark}` : '';

  const toStudent = {
    Pending: [`Your appointment request with ${counsellorName} is now under review.`, 'info'],
    Approved: [`${counsellorName} approved your appointment request for ${when}.`, 'success'],
    Rejected: [`${counsellorName} could not accept your appointment request.${reason}`, 'warning'],
    Scheduled: [`Your appointment with ${counsellorName} is scheduled for ${when}.`, 'success'],
    'In Progress': [`Your counselling session with ${counsellorName} has started.`, 'info'],
    Completed: [
      `Your counselling session with ${counsellorName} is complete. Check Counselling History for notes.`,
      'success',
    ],
    Cancelled: [`Your appointment with ${counsellorName} on ${when} was cancelled.`, 'warning'],
  };

  if (newStatus === 'Cancelled' && actorRole === 'student') {
    // The student cancelled, so tell the counsellor.
    addNotification(
      appointment.counsellorId,
      `${studentName} cancelled the appointment on ${when}.`,
      'warning'
    );
    return;
  }

  if (toStudent[newStatus]) {
    addNotification(appointment.studentId, toStudent[newStatus][0], toStudent[newStatus][1]);
  }

  // When the Admin cancels, the counsellor should know as well.
  if (newStatus === 'Cancelled' && actorRole === 'admin') {
    addNotification(
      appointment.counsellorId,
      `The appointment with ${studentName} on ${when} was cancelled by the Admin.`,
      'warning'
    );
  }
};

// Moves an appointment to a new status if the rules allow it.
//   actorRole: 'student' | 'counsellor' | 'admin'
//   options  : { remark, summary }
//     remark  - reason or message from the counsellor/admin (required to reject)
//     summary - optional session summary saved when completing a session
// Side effects: history entry, session created on "In Progress", session
// closed on "Completed", and notifications.
// Returns { success: true, appointment } or { success: false, error }.
export const changeStatus = (appointmentId, newStatus, actorRole, options = {}) => {
  const appointment = getAppointmentById(appointmentId);
  if (!appointment) return fail('Appointment not found.');

  if (!canTransition(appointment.status, newStatus)) {
    return fail(`An appointment that is "${appointment.status}" cannot be changed to "${newStatus}".`);
  }
  if (!isActionAllowed(appointment.status, newStatus, actorRole)) {
    return fail('Your role is not allowed to make this change.');
  }

  const remark = (options.remark || '').trim();
  if (newStatus === 'Rejected' && !remark) {
    return fail('Please give a reason for rejecting the request.');
  }

  const now = new Date().toISOString();
  const changes = {
    status: newStatus,
    history: [
      ...(appointment.history || []),
      { status: newStatus, at: now, by: ROLE_LABELS[actorRole] || actorRole },
    ],
  };
  if (remark && actorRole !== 'student') {
    changes.counsellorRemark = remark;
  }

  const updated = updateAppointment(appointmentId, changes);

  // A session record exists from the moment the session starts.
  if (newStatus === 'In Progress' && !getSessionByAppointmentId(appointmentId)) {
    addSession({
      appointmentId,
      studentId: appointment.studentId,
      counsellorId: appointment.counsellorId,
      startedAt: now,
      endedAt: null,
      status: 'In Progress',
      summary: '',
    });
  }

  // Close the session when the appointment is completed.
  if (newStatus === 'Completed') {
    const session = getSessionByAppointmentId(appointmentId);
    if (session) {
      updateSession(session.id, {
        status: 'Completed',
        endedAt: now,
        summary: options.summary !== undefined ? options.summary.trim() : session.summary,
      });
    } else {
      addSession({
        appointmentId,
        studentId: appointment.studentId,
        counsellorId: appointment.counsellorId,
        startedAt: now,
        endedAt: now,
        status: 'Completed',
        summary: (options.summary || '').trim(),
      });
    }
  }

  notifyStatusChange(updated, newStatus, actorRole, remark);

  return { success: true, appointment: updated };
};

// ---------- 6. Read helpers for the pages ----------

// Adds studentName, counsellorName and counsellorSpecialization to an appointment.
const withDetails = (appointment) => {
  const student = getUserById(appointment.studentId);
  const counsellor = getUserById(appointment.counsellorId);
  return {
    ...appointment,
    studentName: student ? student.name : 'Unknown student',
    counsellorName: counsellor ? counsellor.name : 'Unknown counsellor',
    counsellorSpecialization: counsellor ? counsellor.specialization || '' : '',
  };
};

// Newest appointment date first; for the same date, later time slots first.
const sortNewestFirst = (a, b) => {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return new Date(b.createdAt) - new Date(a.createdAt);
};

// Every appointment in the system (used by the Admin).
export const getAllAppointmentsDetailed = () => getAppointments().map(withDetails).sort(sortNewestFirst);

export const getAppointmentsForStudent = (studentId) =>
  getAppointments()
    .filter((item) => item.studentId === studentId)
    .map(withDetails)
    .sort(sortNewestFirst);

export const getAppointmentsForCounsellor = (counsellorId) =>
  getAppointments()
    .filter((item) => item.counsellorId === counsellorId)
    .map(withDetails)
    .sort(sortNewestFirst);

// Counts per status, e.g. { Requested: 1, Pending: 2, ..., Cancelled: 0 }.
// Every status is always present so charts and cards never miss a key.
export const getStatusCounts = (appointments) => {
  const counts = {};
  APPOINTMENT_STATUSES.forEach((status) => {
    counts[status] = 0;
  });
  appointments.forEach((item) => {
    if (counts[item.status] !== undefined) counts[item.status] += 1;
  });
  return counts;
};

// Chart-ready list: [{ name: 'Pending', value: 2, color: '#f59e0b' }, ...]
// Statuses with a zero count are left out.
export const getStatusChartData = (appointments) => {
  const counts = getStatusCounts(appointments);
  return APPOINTMENT_STATUSES.filter((status) => counts[status] > 0).map((status) => ({
    name: status,
    value: counts[status],
    color: STATUS_CHART_COLORS[status],
  }));
};