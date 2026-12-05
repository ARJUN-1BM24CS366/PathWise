// src/services/storage.js
// ---------------------------------------------------------------------------
// The ONLY file in PathWise that talks to localStorage directly.
// Every other file (services, context, pages) imports the helpers below.
//
// Layout:
//   1. Keys, low-level read/write and id generator
//   2. initStorage()      - first-run seeding from the static data files
//   3. Users              - Student / Counsellor / Admin accounts
//   4. Student profiles
//   5. Assessment results
//   6. Appointments       - raw storage (status rules are in appointments.js)
//   7. Counselling sessions and notes
//   8. Notifications
//   9. Preparation progress
//  10. Careers, courses, colleges (admin-editable catalogue)
//  11. Login session (who is logged in)
//  12. deleteUser() and resetDemoData()
// ---------------------------------------------------------------------------

import { CAREERS, COURSES } from '../data/careers';
import {
  DEMO_USERS,
  STUDENT_PROFILES,
  ASSESSMENT_RESULTS,
  APPOINTMENTS,
  COUNSELLING_SESSIONS,
  COUNSELLING_NOTES,
  NOTIFICATIONS,
  PROGRESS,
  COLLEGES,
} from '../data/demoData';

// ---------- 1. Keys, low-level helpers ----------

export const STORAGE_KEYS = {
  seedVersion: 'pathwise_seed_version',
  users: 'pathwise_users',
  profiles: 'pathwise_profiles',
  results: 'pathwise_assessment_results',
  appointments: 'pathwise_appointments',
  sessions: 'pathwise_sessions',
  notes: 'pathwise_notes',
  notifications: 'pathwise_notifications',
  progress: 'pathwise_progress',
  careers: 'pathwise_careers',
  courses: 'pathwise_courses',
  colleges: 'pathwise_colleges',
  currentUser: 'pathwise_current_user',
};

// Change this number if the seed data structure changes and you want every
// browser to be re-seeded. (Existing data is replaced when the version differs.)
const SEED_VERSION = '1';

// Reads and parses JSON; returns `fallback` if the key is missing or invalid.
const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    console.error(`PathWise: could not read "${key}" from localStorage`, error);
    return fallback;
  }
};

// Saves a value as JSON. Returns true on success, false on failure.
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`PathWise: could not write "${key}" to localStorage`, error);
    return false;
  }
};

// Unique id such as "apt-lq3k9x-4f2ab". The prefix makes ids easy to recognise.
export const generateId = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

// ---------- 2. First-run seeding ----------

export const initStorage = () => {
  if (read(STORAGE_KEYS.seedVersion, null) === SEED_VERSION) return;

  write(STORAGE_KEYS.users, DEMO_USERS);
  write(STORAGE_KEYS.profiles, STUDENT_PROFILES);
  write(STORAGE_KEYS.results, ASSESSMENT_RESULTS);
  write(STORAGE_KEYS.appointments, APPOINTMENTS);
  write(STORAGE_KEYS.sessions, COUNSELLING_SESSIONS);
  write(STORAGE_KEYS.notes, COUNSELLING_NOTES);
  write(STORAGE_KEYS.notifications, NOTIFICATIONS);
  write(STORAGE_KEYS.progress, PROGRESS);
  write(STORAGE_KEYS.careers, CAREERS);
  write(STORAGE_KEYS.courses, COURSES);
  write(STORAGE_KEYS.colleges, COLLEGES);
  write(STORAGE_KEYS.seedVersion, SEED_VERSION);
};

// ---------- 3. Users ----------
// A user: { id, name, email, password, role, phone, status, createdAt, ... }
// DEMO ONLY: passwords are stored in plain text because this is a frontend-only
// demonstration, not production-secure authentication.

export const getUsers = () => read(STORAGE_KEYS.users, []);

export const saveUsers = (users) => write(STORAGE_KEYS.users, users);

export const getUserById = (id) => getUsers().find((user) => user.id === id) || null;

// Email comparison ignores upper/lower case and extra spaces.
export const getUserByEmail = (email) => {
  const wanted = String(email || '').trim().toLowerCase();
  return getUsers().find((user) => user.email.toLowerCase() === wanted) || null;
};

export const getUsersByRole = (role) => getUsers().filter((user) => user.role === role);

// Adds a new user. Gives it an id and createdAt if missing. Returns the saved user.
export const addUser = (user) => {
  const newUser = {
    status: 'active',
    createdAt: new Date().toISOString(),
    ...user,
    id: user.id || generateId(user.role === 'counsellor' ? 'couns' : 'stud'),
  };
  saveUsers([...getUsers(), newUser]);
  return newUser;
};

// Merges `changes` into the user with this id. Returns the updated user or null.
export const updateUser = (id, changes) => {
  let updated = null;
  const users = getUsers().map((user) => {
    if (user.id !== id) return user;
    updated = { ...user, ...changes, id: user.id };
    return updated;
  });
  saveUsers(users);
  return updated;
};

// ---------- 4. Student profiles ----------
// One profile per student, linked by studentId.

export const getProfiles = () => read(STORAGE_KEYS.profiles, []);

// Blank profile used for newly registered students.
export const createEmptyProfile = (studentId, phone = '') => ({
  studentId,
  phone,
  dateOfBirth: '',
  gender: '',
  institution: '',
  educationLevel: '',
  city: '',
  about: '',
  careerGoal: '',
  marks: {},
  interests: [],
  skills: [],
  updatedAt: new Date().toISOString(),
});

// Returns the saved profile, or a blank one if the student has not saved any yet.
export const getProfile = (studentId) =>
  getProfiles().find((profile) => profile.studentId === studentId) || createEmptyProfile(studentId);

// Creates or replaces the profile for profile.studentId.
export const saveProfile = (profile) => {
  const saved = { ...profile, updatedAt: new Date().toISOString() };
  const others = getProfiles().filter((item) => item.studentId !== saved.studentId);
  write(STORAGE_KEYS.profiles, [...others, saved]);
  return saved;
};

// ---------- 5. Assessment results ----------
// A result: { id, studentId, completedAt, aptitudeScores, personalityScores }
// Every attempt is kept, so students can retake the assessment.

export const getResults = () => read(STORAGE_KEYS.results, []);

// All attempts for one student, newest first.
export const getResultsForStudent = (studentId) =>
  getResults()
    .filter((result) => result.studentId === studentId)
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));

// The most recent attempt, or null if the student has not taken the assessment.
export const getLatestResult = (studentId) => getResultsForStudent(studentId)[0] || null;

export const saveResult = (result) => {
  const saved = {
    ...result,
    id: result.id || generateId('res'),
    completedAt: result.completedAt || new Date().toISOString(),
  };
  write(STORAGE_KEYS.results, [...getResults(), saved]);
  return saved;
};

// ---------- 6. Appointments (raw storage) ----------
// Booking and status-change rules live in services/appointments.js,
// which builds on these functions.

export const getAppointments = () => read(STORAGE_KEYS.appointments, []);

export const saveAppointments = (appointments) => write(STORAGE_KEYS.appointments, appointments);

export const getAppointmentById = (id) =>
  getAppointments().find((appointment) => appointment.id === id) || null;

export const addAppointment = (appointment) => {
  const saved = {
    ...appointment,
    id: appointment.id || generateId('apt'),
    createdAt: appointment.createdAt || new Date().toISOString(),
  };
  saveAppointments([...getAppointments(), saved]);
  return saved;
};

export const updateAppointment = (id, changes) => {
  let updated = null;
  const appointments = getAppointments().map((appointment) => {
    if (appointment.id !== id) return appointment;
    updated = { ...appointment, ...changes, id: appointment.id };
    return updated;
  });
  saveAppointments(appointments);
  return updated;
};

export const deleteAppointment = (id) =>
  saveAppointments(getAppointments().filter((appointment) => appointment.id !== id));

// ---------- 7. Counselling sessions and notes ----------

export const getSessions = () => read(STORAGE_KEYS.sessions, []);

export const saveSessions = (sessions) => write(STORAGE_KEYS.sessions, sessions);

export const getSessionById = (id) => getSessions().find((session) => session.id === id) || null;

export const getSessionByAppointmentId = (appointmentId) =>
  getSessions().find((session) => session.appointmentId === appointmentId) || null;

export const addSession = (session) => {
  const saved = { ...session, id: session.id || generateId('ses') };
  saveSessions([...getSessions(), saved]);
  return saved;
};

export const updateSession = (id, changes) => {
  let updated = null;
  const sessions = getSessions().map((session) => {
    if (session.id !== id) return session;
    updated = { ...session, ...changes, id: session.id };
    return updated;
  });
  saveSessions(sessions);
  return updated;
};

export const getNotes = () => read(STORAGE_KEYS.notes, []);

export const saveNotes = (notes) => write(STORAGE_KEYS.notes, notes);

// Notes for one session, oldest first.
export const getNotesForSession = (sessionId) =>
  getNotes()
    .filter((note) => note.sessionId === sessionId)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

// Notes written about one student, newest first.
export const getNotesForStudent = (studentId) =>
  getNotes()
    .filter((note) => note.studentId === studentId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

export const addNote = (note) => {
  const saved = {
    visibleToStudent: false,
    ...note,
    id: note.id || generateId('note'),
    createdAt: note.createdAt || new Date().toISOString(),
  };
  saveNotes([...getNotes(), saved]);
  return saved;
};

export const updateNote = (id, changes) => {
  let updated = null;
  const notes = getNotes().map((note) => {
    if (note.id !== id) return note;
    updated = { ...note, ...changes, id: note.id };
    return updated;
  });
  saveNotes(notes);
  return updated;
};

export const deleteNote = (id) => saveNotes(getNotes().filter((note) => note.id !== id));

// ---------- 8. Notifications ----------
// A notification: { id, userId, type, message, read, createdAt }

export const getNotifications = () => read(STORAGE_KEYS.notifications, []);

// Notifications for one user, newest first.
export const getNotificationsForUser = (userId) =>
  getNotifications()
    .filter((notification) => notification.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

export const addNotification = (userId, message, type = 'info') => {
  const saved = {
    id: generateId('notif'),
    userId,
    type,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  };
  write(STORAGE_KEYS.notifications, [...getNotifications(), saved]);
  return saved;
};

export const markNotificationRead = (id) =>
  write(
    STORAGE_KEYS.notifications,
    getNotifications().map((notification) =>
      notification.id === id ? { ...notification, read: true } : notification
    )
  );

export const markAllNotificationsRead = (userId) =>
  write(
    STORAGE_KEYS.notifications,
    getNotifications().map((notification) =>
      notification.userId === userId ? { ...notification, read: true } : notification
    )
  );

// ---------- 9. Preparation progress ----------
// A record: { studentId, careerId, completedMilestones: [milestoneId, ...] }

export const getAllProgress = () => read(STORAGE_KEYS.progress, []);

// Returns the student's record, or null if they have not chosen a career yet.
export const getProgress = (studentId) =>
  getAllProgress().find((record) => record.studentId === studentId) || null;

// Creates or replaces the record for record.studentId.
export const saveProgress = (record) => {
  const others = getAllProgress().filter((item) => item.studentId !== record.studentId);
  write(STORAGE_KEYS.progress, [...others, record]);
  return record;
};

// ---------- 10. Careers, courses, colleges ----------
// Seeded from careers.js / demoData.js and editable by the Admin.

export const getCareers = () => read(STORAGE_KEYS.careers, []);

export const saveCareers = (careers) => write(STORAGE_KEYS.careers, careers);

export const getCareerById = (id) => getCareers().find((career) => career.id === id) || null;

export const getCourses = () => read(STORAGE_KEYS.courses, []);

export const saveCourses = (courses) => write(STORAGE_KEYS.courses, courses);

export const getColleges = () => read(STORAGE_KEYS.colleges, []);

// ---------- 11. Login session ----------
// Only the id of the logged-in user is stored; the full user is looked up
// from the users list so profile changes are always reflected.

export const getSessionUserId = () => read(STORAGE_KEYS.currentUser, null);

export const setSessionUserId = (userId) => write(STORAGE_KEYS.currentUser, userId);

export const clearSessionUser = () => {
  try {
    localStorage.removeItem(STORAGE_KEYS.currentUser);
  } catch (error) {
    console.error('PathWise: could not clear the login session', error);
  }
};

// ---------- 12. Deleting users and resetting data ----------

// Deletes a user and everything linked to them (profile, results, appointments,
// sessions, notes, notifications, progress) so no orphaned records remain.
export const deleteUser = (userId) => {
  saveUsers(getUsers().filter((user) => user.id !== userId));
  write(STORAGE_KEYS.profiles, getProfiles().filter((item) => item.studentId !== userId));
  write(STORAGE_KEYS.results, getResults().filter((item) => item.studentId !== userId));
  saveAppointments(
    getAppointments().filter((item) => item.studentId !== userId && item.counsellorId !== userId)
  );
  saveSessions(
    getSessions().filter((item) => item.studentId !== userId && item.counsellorId !== userId)
  );
  saveNotes(getNotes().filter((item) => item.studentId !== userId && item.counsellorId !== userId));
  write(
    STORAGE_KEYS.notifications,
    getNotifications().filter((item) => item.userId !== userId)
  );
  write(STORAGE_KEYS.progress, getAllProgress().filter((item) => item.studentId !== userId));
};

// Removes all PathWise data from localStorage and seeds the demo data again.
// The caller is responsible for logging the user out and reloading the page.
export const resetDemoData = () => {
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`PathWise: could not remove "${key}"`, error);
    }
  });
  initStorage();
};