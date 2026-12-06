// src/pages/admin/ManageAppointments.jsx
// ---------------------------------------------------------------------------
// Admin "Appointments" page (route "/admin/appointments").
//
// Shows every appointment with filters and a status chart. The Admin can
// apply any VALID status transition (changeStatus with role "admin" - the
// lifecycle rules in services/appointments.js still apply), view details,
// and delete an appointment together with its session and notes.
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react';
import { CalendarDays, Inbox, Clock, CheckCircle2, Eye, Trash2 } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { useToast } from '../../context/ToastContext';
import {
  getUsersByRole,
  deleteAppointment,
  getSessions,
  saveSessions,
  getNotes,
  saveNotes,
} from '../../services/storage';
import {
  APPOINTMENT_STATUSES,
  STATUS_VARIANTS,
  changeStatus,
  getAllAppointmentsDetailed,
  getAvailableActions,
  getStatusChartData,
  formatDate,
  formatDateTime,
} from '../../services/appointments';
import {
  PageHeader,
  Card,
  StatCard,
  Button,
  Badge,
  SearchInput,
  Select,
  DataTable,
  Modal,
  Textarea,
  Alert,
  ConfirmDialog,
  Timeline,
  InfoGrid,
  InfoItem,
  EmptyState,
} from '../../components/ui';

const WAITING_STATUSES = ['Requested', 'Pending'];
const ACTIVE_STATUSES = ['Approved', 'Scheduled', 'In Progress'];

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
    placeholder: 'Explain why this request cannot be accepted.',
    confirm: 'Reject request',
    variant: 'danger',
    required: true,
  },
  Cancelled: {
    title: 'Cancel appointment',
    label: 'Reason for cancelling (optional)',
    placeholder: 'The student and the counsellor will be notified.',
    confirm: 'Cancel appointment',
    variant: 'danger',
    required: false,
  },
  Completed: {
    title: 'Complete session',
    label: 'Session summary (optional)',
    placeholder: 'Summarise what was discussed.',
    confirm: 'Mark completed',
    variant: 'success',
    required: false,
  },
};

const matchesSearch = (search, fields) => {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return fields.some((field) => String(field || '').toLowerCase().includes(query));
};

export default function ManageAppointments() {
  const toast = useToast();

  const [appointments, setAppointments] = useState(() => getAllAppointmentsDetailed());
  const counsellors = getUsersByRole('counsellor');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [counsellorFilter, setCounsellorFilter] = useState('');

  const [detailId, setDetailId] = useState(null);
  const [dialog, setDialog] = useState(null); // { appointment, status }
  const [dialogText, setDialogText] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const refresh = () => setAppointments(getAllAppointmentsDetailed());

  // Keep the page up to date while it is open.
  useEffect(() => {
    const timerId = setInterval(() => setAppointments(getAllAppointmentsDetailed()), 4000);
    return () => clearInterval(timerId);
  }, []);

  // ---------- Status changes ----------

  const handleAction = (appointment, status) => {
    if (DIALOG_CONFIG[status]) {
      setDialog({ appointment, status });
      setDialogText('');
      setDialogError('');
      return;
    }
    const result = changeStatus(appointment.id, status, 'admin');
    if (result.success) toast.success(`Appointment for ${appointment.studentName} is now ${status}.`);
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
    const result = changeStatus(appointment.id, status, 'admin', options);
    if (!result.success) {
      setDialogError(result.error);
      return;
    }
    toast.success(`Appointment for ${appointment.studentName} is now ${status}.`);
    setDialog(null);
    refresh();
  };

  // ---------- Delete ----------

  // Removes the appointment, its session(s) and the notes of those sessions.
  const confirmDelete = () => {
    const id = deleteTarget.id;
    const sessionIds = getSessions()
      .filter((session) => session.appointmentId === id)
      .map((session) => session.id);
    saveSessions(getSessions().filter((session) => session.appointmentId !== id));
    saveNotes(getNotes().filter((note) => !sessionIds.includes(note.sessionId)));
    deleteAppointment(id);
    toast.success('Appointment deleted.');
    setDeleteTarget(null);
    refresh();
  };

  // ---------- Derived data ----------

  const rows = appointments.filter(
    (item) =>
      (!statusFilter || item.status === statusFilter) &&
      (!counsellorFilter || item.counsellorId === counsellorFilter) &&
      matchesSearch(search, [item.studentName, item.counsellorName, item.topic])
  );

  const waitingCount = appointments.filter((item) => WAITING_STATUSES.includes(item.status)).length;
  const activeCount = appointments.filter((item) => ACTIVE_STATUSES.includes(item.status)).length;
  const completedCount = appointments.filter((item) => item.status === 'Completed').length;
  const chartData = getStatusChartData(appointments);

  const detail = appointments.find((item) => item.id === detailId) || null;
  const dialogConfig = dialog ? DIALOG_CONFIG[dialog.status] : null;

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
    { key: 'counsellorName', header: 'Counsellor' },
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
          {getAvailableActions(row, 'admin').map((action) => (
            <Button
              key={action.status}
              variant={action.variant}
              size="sm"
              onClick={() => handleAction(row, action.status)}
            >
              {action.label}
            </Button>
          ))}
          <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleteTarget(row)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Appointments"
        subtitle="Monitor every counselling appointment and step in when a request needs attention."
      />

      <div className="stats-grid">
        <StatCard icon={CalendarDays} label="Total appointments" value={appointments.length} />
        <StatCard icon={Inbox} tone="warning" label="Awaiting a decision" value={waitingCount} hint="Requested or pending" />
        <StatCard icon={Clock} tone="info" label="Active" value={activeCount} hint="Approved, scheduled or running" />
        <StatCard icon={CheckCircle2} tone="success" label="Completed" value={completedCount} />
      </div>

      <div className="two-col">
        <Card
          padded={false}
          title={`All appointments (${rows.length})`}
          actions={
            <div className="flex gap-1 flex-wrap items-center">
              <SearchInput
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search student, counsellor, topic..."
              />
              <div style={{ minWidth: 150 }}>
                <Select
                  aria-label="Filter by status"
                  placeholder="All statuses"
                  options={APPOINTMENT_STATUSES}
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                />
              </div>
              <div style={{ minWidth: 170 }}>
                <Select
                  aria-label="Filter by counsellor"
                  placeholder="All counsellors"
                  options={counsellors.map((counsellor) => ({ value: counsellor.id, label: counsellor.name }))}
                  value={counsellorFilter}
                  onChange={(event) => setCounsellorFilter(event.target.value)}
                />
              </div>
            </div>
          }
        >
          <DataTable
            columns={columns}
            rows={rows}
            emptyIcon={CalendarDays}
            emptyTitle="No appointments found"
            emptyMessage={
              search || statusFilter || counsellorFilter
                ? 'Try different filters.'
                : 'Appointments booked by students will appear here.'
            }
          />
        </Card>

        <Card title="Appointments by status">
          {chartData.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No appointments yet" />
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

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
              {dialog.appointment.studentName} with {dialog.appointment.counsellorName}
              <br />
              {dialog.appointment.topic} · {formatDate(dialog.appointment.date)}, {dialog.appointment.timeSlot}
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

      {/* ---------- Details window ---------- */}
      <Modal isOpen={Boolean(detail)} onClose={() => setDetailId(null)} title="Appointment details" size="lg">
        {detail && (
          <div>
            <div className="mb-2">
              <Badge variant={STATUS_VARIANTS[detail.status]}>{detail.status}</Badge>
            </div>
            <InfoGrid>
              <InfoItem label="Student">{detail.studentName}</InfoItem>
              <InfoItem label="Counsellor">{detail.counsellorName}</InfoItem>
              <InfoItem label="Date">{formatDate(detail.date)}</InfoItem>
              <InfoItem label="Time">{detail.timeSlot}</InfoItem>
              <InfoItem label="Mode">{detail.mode}</InfoItem>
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
                <strong>Remark:</strong> {detail.counsellorRemark}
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

      {/* ---------- Delete confirmation ---------- */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete this appointment?"
        message={
          deleteTarget
            ? `The appointment of ${deleteTarget.studentName} with ${deleteTarget.counsellorName} on ${formatDate(deleteTarget.date)} will be deleted together with its session and notes. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete appointment"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}