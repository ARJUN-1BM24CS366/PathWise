// src/pages/admin/AdminDashboard.jsx
// ---------------------------------------------------------------------------
// Administrator home page (route "/admin").
//
// Application statistics read from localStorage:
//   - stat cards (students, counsellors, appointments, assessments, careers, courses)
//   - appointments by status (pie), average aptitude (bar),
//     most recommended careers (bar, from the recommendation engine)
//   - recent appointments and recent registrations
//   - quick links, and a "Reset demo data" action for testing
// ---------------------------------------------------------------------------

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Users,
  CalendarDays,
  ClipboardCheck,
  BookOpen,
  Briefcase,
  RotateCcw,
  ArrowRight,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getUsers, getResults, getCareers, getCourses, resetDemoData } from '../../services/storage';
import { getRecommendationsForStudent } from '../../services/recommendationEngine';
import {
  getAllAppointmentsDetailed,
  getStatusChartData,
  STATUS_VARIANTS,
  formatDate,
} from '../../services/appointments';
import { APTITUDE_DIMENSIONS } from '../../data/careers';
import { PageHeader, Card, StatCard, Button, Badge, Avatar, DataTable, EmptyState, ConfirmDialog } from '../../components/ui';

const PENDING_STATUSES = ['Requested', 'Pending'];

// Reads and summarises everything shown on the dashboard.
const loadData = () => {
  const users = getUsers();
  const students = users.filter((item) => item.role === 'student');
  const counsellors = users.filter((item) => item.role === 'counsellor');
  const appointments = getAllAppointmentsDetailed();

  // Latest assessment result of each student.
  const latestByStudent = {};
  getResults().forEach((result) => {
    const current = latestByStudent[result.studentId];
    if (!current || new Date(result.completedAt) > new Date(current.completedAt)) {
      latestByStudent[result.studentId] = result;
    }
  });
  const latestResults = Object.values(latestByStudent);

  // Average aptitude score per dimension.
  const aptitudeAverages = APTITUDE_DIMENSIONS.map((dimension) => {
    const scores = latestResults.map((result) => result.aptitudeScores[dimension.id] || 0);
    const average = scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : 0;
    return { name: dimension.label.split(' ')[0], fullName: dimension.label, score: average };
  });

  // How many active students have each career as their top recommendation.
  const careerCounts = {};
  students
    .filter((student) => student.status === 'active')
    .forEach((student) => {
      const recommendationData = getRecommendationsForStudent(student.id);
      if (recommendationData.canRecommend && recommendationData.recommendations[0]) {
        const title = recommendationData.recommendations[0].title;
        careerCounts[title] = (careerCounts[title] || 0) + 1;
      }
    });
  const topCareers = Object.entries(careerCounts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
    .slice(0, 6);

  return {
    students,
    counsellors,
    appointments,
    assessedCount: latestResults.length,
    aptitudeAverages,
    topCareers,
    careersCount: getCareers().length,
    coursesCount: getCourses().length,
    recentStudents: [...students].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
  };
};

export default function AdminDashboard() {
  const { logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const data = useMemo(() => loadData(), []);
  const [confirmReset, setConfirmReset] = useState(false);

  const {
    students,
    counsellors,
    appointments,
    assessedCount,
    aptitudeAverages,
    topCareers,
    careersCount,
    coursesCount,
    recentStudents,
  } = data;

  const activeStudents = students.filter((student) => student.status === 'active').length;
  const pendingCount = appointments.filter((item) => PENDING_STATUSES.includes(item.status)).length;
  const statusChart = getStatusChartData(appointments);

  // Restores the original demo data, then sends the admin back to the login page.
  const handleReset = () => {
    resetDemoData();
    logout();
    toast.success('Demo data was reset. Please log in again.');
    navigate('/login', { replace: true });
  };

  const appointmentColumns = [
    {
      key: 'student',
      header: 'Student',
      render: (row) => (
        <div>
          <div className="fw-600">{row.studentName}</div>
          <div className="text-small text-muted">with {row.counsellorName}</div>
        </div>
      ),
    },
    { key: 'topic', header: 'Topic', render: (row) => <span className="truncate">{row.topic}</span> },
    { key: 'date', header: 'Date', render: (row) => <span className="nowrap">{formatDate(row.date)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={STATUS_VARIANTS[row.status]}>{row.status}</Badge>,
    },
  ];

  const studentColumns = [
    {
      key: 'name',
      header: 'Student',
      render: (row) => (
        <div className="flex items-center gap-1">
          <Avatar name={row.name} />
          <div>
            <div className="fw-600">{row.name}</div>
            <div className="text-small text-muted">{row.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Joined',
      render: (row) => <span className="nowrap">{formatDate(row.createdAt.slice(0, 10))}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={row.status === 'active' ? 'success' : 'neutral'}>
          {row.status === 'active' ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Administrator Dashboard"
        subtitle="An overview of users, appointments and assessment activity across PathWise."
      />

      {/* ---------- Stat cards ---------- */}
      <div className="stats-grid">
        <StatCard
          icon={GraduationCap}
          label="Students"
          value={students.length}
          hint={`${activeStudents} active`}
        />
        <StatCard icon={Users} tone="accent" label="Counsellors" value={counsellors.length} />
        <StatCard
          icon={CalendarDays}
          tone="info"
          label="Appointments"
          value={appointments.length}
          hint={`${pendingCount} awaiting a decision`}
        />
        <StatCard
          icon={ClipboardCheck}
          tone="success"
          label="Assessments completed"
          value={assessedCount}
          hint={`of ${students.length} students`}
        />
        <StatCard icon={Briefcase} tone="warning" label="Careers" value={careersCount} />
        <StatCard icon={BookOpen} tone="danger" label="Courses" value={coursesCount} />
      </div>

      {/* ---------- Charts ---------- */}
      <div className="grid-3 mb-3">
        <Card title="Appointments by status">
          {statusChart.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No appointments yet" />
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusChart} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={2}>
                    {statusChart.map((entry) => (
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

        <Card title="Average aptitude" subtitle="Latest result of each student">
          {assessedCount === 0 ? (
            <EmptyState icon={BarChart3} title="No assessments yet" />
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={aptitudeAverages} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e3e7f1" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Average']}
                    labelFormatter={(label, payload) => (payload && payload[0] ? payload[0].payload.fullName : label)}
                  />
                  <Bar dataKey="score" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Most recommended careers" subtitle="Top match per student">
          {topCareers.length === 0 ? (
            <EmptyState icon={BarChart3} title="No recommendations yet" />
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topCareers} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e3e7f1" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => [value, 'Students']} />
                  <Bar dataKey="value" fill="#7c3aed" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* ---------- Recent activity ---------- */}
      <div className="two-col mb-3">
        <Card
          padded={false}
          title="Recent appointments"
          actions={
            <Button to="/admin/appointments" variant="ghost" size="sm" icon={ArrowRight}>
              View all
            </Button>
          }
        >
          <DataTable
            columns={appointmentColumns}
            rows={appointments.slice(0, 5)}
            emptyIcon={CalendarDays}
            emptyTitle="No appointments yet"
          />
        </Card>

        <Card
          padded={false}
          title="Recent registrations"
          actions={
            <Button to="/admin/users" variant="ghost" size="sm" icon={ArrowRight}>
              Manage
            </Button>
          }
        >
          <DataTable
            columns={studentColumns}
            rows={recentStudents}
            emptyIcon={GraduationCap}
            emptyTitle="No students yet"
          />
        </Card>
      </div>

      {/* ---------- Quick links and demo data ---------- */}
      <div className="grid-2">
        <Card title="Quick links">
          <div className="flex gap-1 flex-wrap">
            <Button to="/admin/users" variant="secondary" icon={Users}>
              Manage users
            </Button>
            <Button to="/admin/careers" variant="secondary" icon={BookOpen}>
              Careers & courses
            </Button>
            <Button to="/admin/appointments" variant="secondary" icon={CalendarDays}>
              Appointments
            </Button>
          </div>
        </Card>

        <Card title="Demo data" subtitle="For testing this demonstration app">
          <p className="text-muted text-small">
            Restore the original demo accounts, appointments and results. Everything you added or changed in this
            browser is erased, and you will be logged out.
          </p>
          <Button variant="danger" icon={RotateCcw} onClick={() => setConfirmReset(true)}>
            Reset demo data
          </Button>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={confirmReset}
        title="Reset all demo data?"
        message="All users, profiles, assessment results, appointments, notes and catalogue changes made in this browser will be replaced by the original demo data. This cannot be undone."
        confirmLabel="Reset data"
        onConfirm={handleReset}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}