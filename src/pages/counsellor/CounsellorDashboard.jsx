// src/pages/counsellor/CounsellorDashboard.jsx
// ---------------------------------------------------------------------------
// Counsellor home page (route "/counsellor").
//
// Shows this counsellor's workload from localStorage:
//   - stat cards (students, pending requests, upcoming and completed sessions)
//   - requests that still need a decision
//   - upcoming sessions
//   - appointments by status (pie chart)
// The data is re-read every few seconds so new requests appear automatically.
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react';
import { Users, Inbox, CalendarClock, CheckCircle2, ArrowRight, CalendarDays } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { getUsersByRole, getResults } from '../../services/storage';
import {
  getAppointmentsForCounsellor,
  getStatusChartData,
  STATUS_VARIANTS,
  formatDate,
  getTodayString,
} from '../../services/appointments';
import { Card, StatCard, Button, Badge, EmptyState } from '../../components/ui';

const REQUEST_STATUSES = ['Requested', 'Pending'];
const ACTIVE_STATUSES = ['Approved', 'Scheduled', 'In Progress'];

// Soonest appointment date first.
const byDateAscending = (a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1);

// Reads everything this page needs for one counsellor.
const loadData = (counsellorId) => {
  const students = getUsersByRole('student').filter((student) => student.status === 'active');
  const assessedIds = new Set(getResults().map((result) => result.studentId));
  return {
    students,
    assessedCount: students.filter((student) => assessedIds.has(student.id)).length,
    appointments: getAppointmentsForCounsellor(counsellorId),
  };
};

export default function CounsellorDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(() => loadData(user.id));

  // Keep the page up to date while it is open.
  useEffect(() => {
    const timerId = setInterval(() => setData(loadData(user.id)), 4000);
    return () => clearInterval(timerId);
  }, [user.id]);

  const { students, assessedCount, appointments } = data;
  const today = getTodayString();

  const requests = appointments.filter((item) => REQUEST_STATUSES.includes(item.status)).sort(byDateAscending);
  const upcoming = appointments
    .filter((item) => ACTIVE_STATUSES.includes(item.status) && (item.status === 'In Progress' || item.date >= today))
    .sort(byDateAscending);
  const completedCount = appointments.filter((item) => item.status === 'Completed').length;
  const chartData = getStatusChartData(appointments);

  return (
    <div>
      {/* ---------- Welcome banner ---------- */}
      <div className="hero-banner mb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2>Welcome, {user.name}</h2>
            <p>
              {requests.length > 0
                ? `You have ${requests.length} appointment request${requests.length === 1 ? '' : 's'} waiting for review.`
                : 'You are all caught up. No appointment requests are waiting for review.'}
            </p>
          </div>
          <Button to="/counsellor/sessions" variant="secondary" icon={ArrowRight}>
            Requests & sessions
          </Button>
        </div>
      </div>

      {/* ---------- Stat cards ---------- */}
      <div className="stats-grid">
        <StatCard
          icon={Users}
          label="Registered students"
          value={students.length}
          hint={`${assessedCount} completed the assessment`}
        />
        <StatCard
          icon={Inbox}
          tone="warning"
          label="Requests to review"
          value={requests.length}
          hint="Requested or pending"
        />
        <StatCard
          icon={CalendarClock}
          tone="info"
          label="Upcoming sessions"
          value={upcoming.length}
          hint="Approved, scheduled or running"
        />
        <StatCard
          icon={CheckCircle2}
          tone="success"
          label="Completed sessions"
          value={completedCount}
          hint="All time"
        />
      </div>

      <div className="two-col">
        {/* ---------- Left column ---------- */}
        <div className="flex flex-col gap-2">
          <Card
            title="Requests needing review"
            actions={
              <Button to="/counsellor/sessions" variant="ghost" size="sm">
                Manage
              </Button>
            }
          >
            {requests.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="No requests waiting"
                message="New appointment requests from students will appear here."
              />
            ) : (
              requests.slice(0, 5).map((item) => (
                <div key={item.id} className="list-row">
                  <div style={{ minWidth: 0 }}>
                    <div className="fw-600 truncate">{item.studentName}</div>
                    <div className="text-small text-muted truncate">{item.topic}</div>
                    <div className="text-small text-faint">
                      {formatDate(item.date)}, {item.timeSlot} · {item.mode}
                    </div>
                  </div>
                  <Badge variant={STATUS_VARIANTS[item.status]}>{item.status}</Badge>
                </div>
              ))
            )}
          </Card>

          <Card title="Upcoming sessions">
            {upcoming.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No upcoming sessions"
                message="Approved and scheduled sessions will be listed here."
              />
            ) : (
              upcoming.slice(0, 5).map((item) => (
                <div key={item.id} className="list-row">
                  <div style={{ minWidth: 0 }}>
                    <div className="fw-600 truncate">{item.studentName}</div>
                    <div className="text-small text-muted truncate">{item.topic}</div>
                    <div className="text-small text-faint">
                      {formatDate(item.date)}, {item.timeSlot} · {item.mode}
                    </div>
                  </div>
                  <Badge variant={STATUS_VARIANTS[item.status]}>{item.status}</Badge>
                </div>
              ))
            )}
          </Card>
        </div>

        {/* ---------- Right column ---------- */}
        <div className="flex flex-col gap-2">
          <Card title="Appointments by status">
            {chartData.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No appointments yet"
                message="The chart appears once students book sessions with you."
              />
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={50}
                      outerRadius={85}
                      paddingAngle={2}
                    >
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

          <Card title="Your students">
            <p className="text-muted text-small">
              Review academic profiles, assessment results, career recommendations and preparation progress for
              every registered student.
            </p>
            <Button to="/counsellor/students" variant="secondary" icon={Users}>
              View students
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}