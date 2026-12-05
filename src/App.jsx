// src/App.jsx
// ---------------------------------------------------------------------------
// The complete route table for PathWise.
//
//   Public        /  /login  /register
//   Student       /student  /student/profile  /student/assessment
//                 /student/recommendations  /student/explore
//                 /student/appointments  /student/progress
//   Counsellor    /counsellor  /counsellor/profile  /counsellor/students
//                 /counsellor/sessions
//   Admin         /admin  /admin/users  /admin/careers  /admin/appointments
//   All roles     /system-design   (UML diagrams)
//
// Structure of the protected part:
//   ProtectedRoute (must be logged in)
//     DashboardLayout (sidebar + topbar, stays mounted between pages)
//       ProtectedRoute allowedRoles=[...]  (one per role)
//         pages
// ---------------------------------------------------------------------------

import { Routes, Route } from 'react-router-dom';
import { SearchX } from 'lucide-react';

import ProtectedRoute, { PublicRoute } from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';
import { Button, EmptyState } from './components/ui';

// Public pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Shared page
import UmlDiagramsPage from './pages/UmlDiagramsPage';

// Student pages
import StudentDashboard from './pages/student/StudentDashboard';
import StudentProfile from './pages/student/StudentProfile';
import Assessment from './pages/student/Assessment';
import Recommendations from './pages/student/Recommendations';
import Explore from './pages/student/Explore';
import Appointments from './pages/student/Appointments';
import Progress from './pages/student/Progress';

// Counsellor pages
import CounsellorDashboard from './pages/counsellor/CounsellorDashboard';
import CounsellorProfile from './pages/counsellor/CounsellorProfile';
import CounsellorStudents from './pages/counsellor/CounsellorStudents';
import CounsellorSessions from './pages/counsellor/CounsellorSessions';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageUsers from './pages/admin/ManageUsers';
import ManageCareers from './pages/admin/ManageCareers';
import ManageAppointments from './pages/admin/ManageAppointments';

// Shown for any URL that does not match a route.
function NotFound() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
      <EmptyState
        icon={SearchX}
        title="Page not found"
        message="The page you are looking for does not exist or has been moved."
        action={
          <Button to="/" className="mt-2">
            Back to home
          </Button>
        }
      />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* ---------- Public ---------- */}
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        }
      />

      {/* ---------- Logged-in area (shared dashboard shell) ---------- */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          {/* Student */}
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/student/profile" element={<StudentProfile />} />
            <Route path="/student/assessment" element={<Assessment />} />
            <Route path="/student/recommendations" element={<Recommendations />} />
            <Route path="/student/explore" element={<Explore />} />
            <Route path="/student/appointments" element={<Appointments />} />
            <Route path="/student/progress" element={<Progress />} />
          </Route>

          {/* Counsellor */}
          <Route element={<ProtectedRoute allowedRoles={['counsellor']} />}>
            <Route path="/counsellor" element={<CounsellorDashboard />} />
            <Route path="/counsellor/profile" element={<CounsellorProfile />} />
            <Route path="/counsellor/students" element={<CounsellorStudents />} />
            <Route path="/counsellor/sessions" element={<CounsellorSessions />} />
          </Route>

          {/* Administrator */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<ManageUsers />} />
            <Route path="/admin/careers" element={<ManageCareers />} />
            <Route path="/admin/appointments" element={<ManageAppointments />} />
          </Route>

          {/* Available to every logged-in role */}
          <Route path="/system-design" element={<UmlDiagramsPage />} />
        </Route>
      </Route>

      {/* ---------- Anything else ---------- */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}