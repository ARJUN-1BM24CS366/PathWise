// src/components/ProtectedRoute.jsx
// ---------------------------------------------------------------------------
// Route guards for PathWise.
//
// ProtectedRoute - only lets logged-in users with an allowed role through.
//   <Route element={<ProtectedRoute allowedRoles={['student']} />}>
//     <Route path="/student" element={<StudentDashboard />} />
//   </Route>
//   - Not logged in      -> redirected to /login (the wanted page is remembered
//                           in location.state.from so the login page can return)
//   - Wrong role         -> redirected to the user's own dashboard
//   - allowedRoles empty -> any logged-in user is allowed
//
// PublicRoute - for /login and /register. A user who is already logged in is
//   sent straight to their dashboard instead of seeing the form again.
//
// Both render <Outlet /> when used as a layout route, or `children` when
// wrapped around a single element.
//
// Note: this is front-end role checking for the demonstration app only; it
// does not replace real server-side authorisation.
// ---------------------------------------------------------------------------

import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, getHomePath } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePath(user.role)} replace />;
  }

  return children || <Outlet />;
}

export function PublicRoute({ children }) {
  const { user, isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to={getHomePath(user.role)} replace />;
  }

  return children || <Outlet />;
}