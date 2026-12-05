// src/pages/counsellor/CounsellorSessions.jsx
// ---------------------------------------------------------------------------
// Counsellor "Requests & Sessions" page (route "/counsellor/sessions").
//
// Tabs:
//   Requests         - Requested / Pending: review, approve or reject
//   Upcoming         - Approved / Scheduled / In Progress: schedule, start,
//                      complete or cancel
//   History          - Completed / Rejected / Cancelled
//   Sessions & Notes - session summaries and counselling notes
//
// Status changes always go through changeStatus() (services/appointments.js),
// which checks the lifecycle, records history, creates/closes the
// CounsellingSession and notifies the student.
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react';
import { Inbox, CalendarClock, History, FileText, Eye, Plus, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  getSessions,
  getNotes,
  getUserById,
  updateSession,
  addNote,
  updateNote,
  deleteNote,
  addNotification,
} from '../../services/storage';
import {
  STATUS_VARIANTS,
  changeStatus,
  getAppointmentsForCounsellor,
  getAvailableActions,
  formatDate,
  formatDateTime,
} from '../../services/appointments';
import {
  PageHeader,
  Card,
  Tabs,
  Button,
  Badge,
  Modal,
  ConfirmDialog,
  DataTable,
  Textarea,
  Checkbox,
  Alert,
  EmptyState,
  Timeline,
  InfoGrid,
  InfoItem,
} from '../../components/ui';

const REQUEST_STATUSES = ['Requested', 'Pending'];
const ACTIVE_STATUSES = ['Approved', 'Scheduled', 'In Progress'];
const HISTORY_STATUSES = ['Completed', 'Rejected', 'Cancelled'];

// These status changes open a small window for a message before saving.
const DIALOG_CONFIG = {
  Approved: {
    title: 'Approve appointment request',
    label: 'Message to the student (optional)',
    placeholder: 'For example: Please bring your latest marks.',
    confirm: 'Approve',
    variant: 'success',
    required: false,
  },
  Rejected: {
    title: 'Reject appointment request',
    label: 'Reason for rejecting (required)',
    placeholder: 'Explain why you cannot accept this request.',
    confirm: 'Reject request',
    variant: 'danger',
    required: true,
  },
  Cancelled: {
    title: 'Cancel appointment',
    label: 'Reason for cancelling (optional)',
    placeholder: 'The student will be notified.',
    confirm: 'Cancel appointment',
    variant: 'danger',
    required: false,
  },
  Completed: {
    title: 'Complete session',
    label: 'Session summary (optional)',
    placeholder: 'Summarise what was discussed and the agreed next steps.',
    confirm: 'Mark completed',
    variant: 'success',
    required: false,
  },
};

// Reads everything this page needs for one counsellor.
const loadData = (counsellorId) => ({
  appointments: getAppointmentsForCounsellor(counsellorId),
  sessions: getSessions()
    .filter((session) => session.counsellorId === counsellorId)
    .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt)),
  notes: getNotes().filter((note) => note.counsellorId === counsellorId),
});

export default function CounsellorSessions() {
  const { user } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(() => loadData(user.id));
  const [tab, setTab] = useState('requests');
  const [detailId, setDetailId] = useState(null);

  // Status-change window
  const [dialog, setDialog] = useState(null); // { appointment, status }
  const [dialogText, setDialogText] = useState('');
  const [dialogError, setDialogError] = useState('');

  // Note window
  const [noteDialog, setNoteDialog] = useState(null); // { session, note } (note is null for a new note)
  const [noteForm, setNoteForm] = useState({ content: '', visibleToStudent: false });
  const [noteError, setNoteError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Session summary window
  const [summarySession, setSummarySession] = useState(null);
  const [summaryText, setSummaryText] = useState('');

  const refresh = () => setData(loadData(user.id));

  // Keep the page up to date while it is open.
  useEffect(() => {
    const timerId = setInterval(() => setData(loadData(user.id)), 4000);
    return () => clearInterval(timerId);
  }, [user.id]);

  const { appointments, sessions, notes } = data;
  const requests = appointments.filter((item) => REQUEST_STATUSES.includes(item.status));
  const active = appointments.filter((item) => ACTIVE_STATUSES.includes(item.status));
  const history = appointments.filter((item) => HISTORY_STATUSES.includes(item.status));
  const appointmentById = Object.fromEntries(appointments.map((item) => [item.id, item]));
  const detail = appointments.find((item) => item.id === detailId) || null;

  // ---------- Status changes ----------

  const openDialog = (appointment, status) => {
    // When completing, start from the summary that may already exist.
    const existing =
      status === 'Completed' ? sessions.find((session) => session.appointmentId === appointment.id) : null;
    setDialog({ appointment, status });
    setDialogText(existing ? existing.summary || '' : '');
    setDialogError('');
  };

  const handleAction = (appointment, status) => {
    if (DIALOG_CONFIG[status]) {
      openDialog(appointment, status);
      return;
    }
    const result = changeStatus(appointment.id, status, 'counsellor');
    if (result.success) toast.success(`${appointment.studentName}: appointment is now ${status}.`);
    else toast.error(result.error);
    refresh();
  };

  const submitDialog = () => {
    const { appointment, status } = dialog;
    const config = DIALOG_CONFIG[status];
    if (config.required && !dialogText.trim()) {
      setDialogError('Please give a reason before continuing.');
      return;
    }
    const options = status === 'Completed' ? { summary: dialogText } : { remark: dialogText };
    const result = changeStatus(appointment.id, status, 'counsellor', options);
    if (!result.success) {
      setDialogError(result.error);
      return;
    }
    toast.success(`${appointment.studentName}: appointment is now ${status}.`);
    setDialog(null);
    refresh();
  };

  // ---------- Notes ----------

  const openNoteDialog = (session, note = null) => {
    setNoteDialog({ session, note });
    setNoteForm({
      content: note ? note.content : '',
      visibleToStudent: note ? note.visibleToStudent : false,
    });
    setNoteError('');
  };

  const notifyShared = (session) =>
    addNotification(
      session.studentId,
      `${user.name} shared a new note with you. Check Counselling History.`,
      'info'
    );

  const saveNote = () => {
    const content = noteForm.content.trim();
    if (content.length < 5) {
      setNoteError('Please write at least 5 characters.');
      return;
    }
    const { session, note } = noteDialog;
    if (note) {
      updateNote(note.id, { content, visibleToStudent: noteForm.visibleToStudent });
      if (noteForm.visibleToStudent && !note.visibleToStudent) notifyShared(session);
      toast.success('Note updated.');
    } else {
      addNote({
        sessionId: session.id,
        studentId: session.studentId,
        counsellorId: user.id,
        content,
        visibleToStudent: noteForm.visibleToStudent,
      });
      if (noteForm.visibleToStudent) notifyShared(session);
      toast.success('Note added.');
    }
    setNoteDialog(null);
    refresh();
  };

  const confirmDeleteNote = () => {
    deleteNote(deleteTarget.id);
    toast.success('Note deleted.');
    setDeleteTarget(null);
    refresh();
  };

  // ---------- Session summary ----------

  const openSummary = (session) => {
    setSummarySession(session);
    setSummaryText(session.summary || '');
  };

  const saveSummary = () => {
    updateSession(summarySession.id, { summary: summaryText.trim() });
    toast.success('Session summary saved.');
    setSummarySession(null);
    refresh();
  };

  // ---------- Table columns (shared by the three appointment tabs) ----------

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (row) => (
        <div>
          <div className="fw-600">{row.studentName}</div>
          <div className="text-small text-muted">{row.topic}</div>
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
          <Button variant="secondary" size="sm" icon={Eye} onClick={() => setDetailId(row.id)}>
            Details
          </Button>
          {getAvailableActions(row, 'counsellor').map((action) => (
            <Button
              key={action.status}
              variant={action.variant}
              size="sm"
              onClick={() => handleAction(row, action.status)}
            >
              {action.label}
            </Button>
          ))}
        </div>
      ),
    },
  ];

  const tabs = [
    { id: 'requests', label: 'Requests', icon: Inbox, count: requests.length },
    { id: 'upcoming', label: 'Upcoming', icon: CalendarClock, count: active.length },
    { id: 'history', label: 'History', icon: History, count: history.length },
    { id: 'notes', label: 'Sessions & Notes', icon: FileText, count: sessions.length },
  ];

  const dialogConfig = dialog ? DIALOG_CONFIG[dialog.status] : null;

  return (
    <div>
      <PageHeader
        title="Requests & Sessions"
        subtitle="Review appointment requests, run your counselling sessions and keep notes."
      />

      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === 'requests' && (
        <Card padded={false} title="Appointment requests" subtitle="Start a review, then approve or reject.">
          <DataTable
            columns={columns}
            rows={requests}
            emptyIcon={Inbox}
            emptyTitle="No requests waiting"
            emptyMessage="New requests from students will appear here."
          />
        </Card>
      )}

      {tab === 'upcoming' && (
        <Card padded={false} title="Upcoming and active sessions">
          <DataTable
            columns={columns}
            rows={active}
            emptyIcon={CalendarClock}
            emptyTitle="No upcoming sessions"
            emptyMessage="Approve a request to see it here."
          />
        </Card>
      )}

      {tab === 'history' && (
        <Card padded={false} title="Appointment history">
          <DataTable
            columns={columns}
            rows={history}
            emptyIcon={History}
            emptyTitle="No history yet"
            emptyMessage="Completed, rejected and cancelled appointments appear here."
          />
        </Card>
      )}

      {tab === 'notes' &&
        (sessions.length === 0 ? (
          <Card>
            <EmptyState
              icon={FileText}
              title="No sessions yet"
              message="A session is created when you start an appointment. You can then add a summary and notes."
            />
          </Card>
        ) : (
          <div className="flex flex-col gap-2">
            {sessions.map((session) => {
              const appointment = appointmentById[session.appointmentId];
              const student = getUserById(session.studentId);
              const studentName = appointment ? appointment.studentName : student ? student.name : 'Student';
              const sessionNotes = notes
                .filter((note) => note.sessionId === session.id)
                .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

              return (
                <Card
                  key={session.id}
                  title={appointment ? appointment.topic : 'Counselling session'}
                  subtitle={`${studentName} · started ${formatDateTime(session.startedAt)}`}
                  actions={
                    <>
                      <Badge variant={session.status === 'Completed' ? 'success' : 'warning'}>{session.status}</Badge>
                      <Button variant="secondary" size="sm" icon={Pencil} onClick={() => openSummary(session)}>
                        Edit summary
                      </Button>
                      <Button size="sm" icon={Plus} onClick={() => openNoteDialog(session)}>
                        Add note
                      </Button>
                    </>
                  }
                >
                  <div className="career-section-title" style={{ marginTop: 0 }}>
                    Session summary
                  </div>
                  <p className="mb-0">{session.summary || 'No summary yet.'}</p>

                  <div className="career-section-title">Notes</div>
                  {sessionNotes.length === 0 ? (
                    <p className="text-muted text-small mb-0">No notes for this session yet.</p>
                  ) : (
                    sessionNotes.map((note) => (
                      <div key={note.id} className={`note-card ${note.visibleToStudent ? '' : 'private'}`}>
                        <div>{note.content}</div>
                        <div className="note-meta">
                          <Badge variant={note.visibleToStudent ? 'success' : 'warning'}>
                            {note.visibleToStudent ? 'Shared with student' : 'Private'}
                          </Badge>
                          {formatDateTime(note.createdAt)}
                          <Button variant="ghost" size="sm" icon={Pencil} onClick={() => openNoteDialog(session, note)}>
                            Edit
                          </Button>
                          <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleteTarget(note)}>
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </Card>
              );
            })}
          </div>
        ))}

      {/* ---------- Status change window ---------- */}
      <Modal
        isOpen={Boolean(dialog)}
        onClose={() => setDialog(null)}
        title={dialogConfig ? dialogConfig.title : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              Back
            </Button>
            {dialogConfig && (
              <Button variant={dialogConfig.variant} onClick={submitDialog}>
                {dialogConfig.confirm}
              </Button>
            )}
          </>
        }
      >
        {dialog && (
          <div>
            <p className="text-muted">
              {dialog.appointment.studentName} · {dialog.appointment.topic}
              <br />
              {formatDate(dialog.appointment.date)}, {dialog.appointment.timeSlot}
            </p>
            {dialogError && (
              <Alert variant="danger" className="mb-2">
                {dialogError}
              </Alert>
            )}
            <Textarea
              label={dialogConfig.label}
              placeholder={dialogConfig.placeholder}
              value={dialogText}
              onChange={(event) => {
                setDialogText(event.target.value);
                setDialogError('');
              }}
              required={dialogConfig.required}
            />
          </div>
        )}
      </Modal>

      {/* ---------- Note window ---------- */}
      <Modal
        isOpen={Boolean(noteDialog)}
        onClose={() => setNoteDialog(null)}
        title={noteDialog && noteDialog.note ? 'Edit note' : 'Add counselling note'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setNoteDialog(null)}>
              Cancel
            </Button>
            <Button onClick={saveNote}>Save note</Button>
          </>
        }
      >
        <Textarea
          label="Note"
          placeholder="Write your observations, advice or next steps."
          value={noteForm.content}
          onChange={(event) => {
            setNoteForm((current) => ({ ...current, content: event.target.value }));
            setNoteError('');
          }}
          error={noteError}
          required
        />
        <Checkbox
          label="Share this note with the student"
          checked={noteForm.visibleToStudent}
          onChange={(event) => setNoteForm((current) => ({ ...current, visibleToStudent: event.target.checked }))}
        />
        <p className="text-small text-muted mt-1 mb-0">
          Private notes are visible only to you. Shared notes appear in the student&apos;s Counselling History.
        </p>
      </Modal>

      {/* ---------- Session summary window ---------- */}
      <Modal
        isOpen={Boolean(summarySession)}
        onClose={() => setSummarySession(null)}
        title="Session summary"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSummarySession(null)}>
              Cancel
            </Button>
            <Button onClick={saveSummary}>Save summary</Button>
          </>
        }
      >
        <Textarea
          label="Summary"
          placeholder="Summarise what was discussed and the agreed next steps."
          value={summaryText}
          onChange={(event) => setSummaryText(event.target.value)}
        />
      </Modal>

      {/* ---------- Appointment details window ---------- */}
      <Modal isOpen={Boolean(detail)} onClose={() => setDetailId(null)} title="Appointment details" size="lg">
        {detail && (
          <div>
            <div className="mb-2">
              <Badge variant={STATUS_VARIANTS[detail.status]}>{detail.status}</Badge>
            </div>
            <InfoGrid>
              <InfoItem label="Student">{detail.studentName}</InfoItem>
              <InfoItem label="Mode">{detail.mode}</InfoItem>
              <InfoItem label="Date">{formatDate(detail.date)}</InfoItem>
              <InfoItem label="Time">{detail.timeSlot}</InfoItem>
              <InfoItem label="Requested on">{formatDateTime(detail.createdAt)}</InfoItem>
            </InfoGrid>

            <div className="career-section-title">Topic</div>
            <p className="mb-0">{detail.topic}</p>

            {detail.message && (
              <>
                <div className="career-section-title">Student&apos;s message</div>
                <p className="mb-0">{detail.message}</p>
              </>
            )}

            {detail.counsellorRemark && (
              <Alert variant="info" className="mt-2">
                <strong>Your remark:</strong> {detail.counsellorRemark}
              </Alert>
            )}

            <div className="career-section-title">Status history</div>
            <Timeline
              items={(detail.history || []).map((entry) => ({
                title: entry.status,
                time: formatDateTime(entry.at),
                note: `By ${entry.by}`,
              }))}
            />
          </div>
        )}
      </Modal>

      {/* ---------- Delete note confirmation ---------- */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete this note?"
        message="The note will be removed permanently. This cannot be undone."
        confirmLabel="Delete note"
        onConfirm={confirmDeleteNote}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}