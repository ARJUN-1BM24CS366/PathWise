// src/components/DashboardLayout.jsx
// ---------------------------------------------------------------------------
// The shared app shell for Student, Counsellor and Admin: sidebar, topbar
// (page title, theme toggle, notifications, user chip) and the page content
// area.
//
// It is used as a layout route in App.jsx:
//   <Route element={<ProtectedRoute />}>
//     <Route element={<DashboardLayout />}>
//       <Route path="/student" element={<StudentDashboard />} />
//       ...
//
// The sidebar links depend on the logged-in user's role (NAV_BY_ROLE below).
// The UML page (/system-design) appears in every role's sidebar.
// ---------------------------------------------------------------------------

import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  UserCircle,
  ClipboardCheck,
  Sparkles,
  Compass,
  CalendarCheck,
  CalendarClock,
  TrendingUp,
  Users,
  BookOpen,
  CalendarDays,
  Network,
  Bell,
  Menu,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ThemeToggle } from '../context/ThemeContext';
import {
  getNotificationsForUser,
  markNotificationRead,
  markAllNotificationsRead,
} from '../services/storage';
import { formatDateTime } from '../services/appointments';
import { Avatar } from './ui';

// ---------- Sidebar links per role ----------
// `end: true` means the link is active only on that exact path
// (so "Dashboard" is not highlighted on every sub-page).

const UML_ITEM = { to: '/system-design', label: 'System Design / UML', icon: Network };

const NAV_BY_ROLE = {
  student: [
    {
      label: 'Main',
      items: [
        { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/student/profile', label: 'My Profile', icon: UserCircle },
        { to: '/student/assessment', label: 'Assessment', icon: ClipboardCheck },
        { to: '/student/recommendations', label: 'Recommendations', icon: Sparkles },
      ],
    },
    {
      label: 'Explore & Plan',
      items: [
        { to: '/student/explore', label: 'Explore', icon: Compass },
        { to: '/student/appointments', label: 'Appointments', icon: CalendarCheck },
        { to: '/student/progress', label: 'Progress Tracker', icon: TrendingUp },
      ],
    },
    { label: 'Project', items: [UML_ITEM] },
  ],
  counsellor: [
    {
      label: 'Main',
      items: [
        { to: '/counsellor', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/counsellor/profile', label: 'My Profile', icon: UserCircle },
        { to: '/counsellor/students', label: 'Students', icon: Users },
        { to: '/counsellor/sessions', label: 'Requests & Sessions', icon: CalendarClock },
      ],
    },
    { label: 'Project', items: [UML_ITEM] },
  ],
  admin: [
    {
      label: 'Administration',
      items: [
        { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/admin/users', label: 'Manage Users', icon: Users },
        { to: '/admin/careers', label: 'Careers & Courses', icon: BookOpen },
        { to: '/admin/appointments', label: 'Appointments', icon: CalendarDays },
      ],
    },
    { label: 'Project', items: [UML_ITEM] },
  ],
};

const ROLE_NAMES = {
  student: 'Student',
  counsellor: 'Counsellor',
  admin: 'Administrator',
};

// How often (in milliseconds) the notification list is refreshed.
const NOTIFICATION_REFRESH_MS = 4000;

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState(() => (user ? getNotificationsForUser(user.id) : []));
  const notifRef = useRef(null);

  const userId = user ? user.id : null;
  const pathname = location.pathname;

  // Reload notifications on every page change and every few seconds.
  useEffect(() => {
    if (!userId) return undefined;
    const load = () => setNotifications(getNotificationsForUser(userId));
    load();
    const timerId = setInterval(load, NOTIFICATION_REFRESH_MS);
    return () => clearInterval(timerId);
  }, [userId, pathname]);

  // Close the notification panel when the user clicks outside of it.
  useEffect(() => {
    if (!notifOpen) return undefined;
    const handleClick = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [notifOpen]);

  if (!user) return null;

  const groups = NAV_BY_ROLE[user.role] || [];
  const allItems = groups.flatMap((group) => group.items);

  // The topbar title is the sidebar item whose path best matches the URL.
  const currentItem = allItems
    .filter((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0];
  const pageTitle = currentItem ? currentItem.label : 'PathWise';

  const unreadCount = notifications.filter((item) => !item.read).length;

  const closeSidebar = () => setSidebarOpen(false);

  const handleLogout = () => {
    logout();
    toast.info('You have been logged out.');
    navigate('/', { replace: true });
  };

  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markNotificationRead(notification.id);
      setNotifications(getNotificationsForUser(user.id));
    }
  };

  const handleMarkAllRead = () => {
    markAllNotificationsRead(user.id);
    setNotifications(getNotificationsForUser(user.id));
  };

  return (
    <div className="app-shell">
      {/* ---------- Sidebar ---------- */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Main navigation">
        <NavLink to={groups[0].items[0].to} className="sidebar-brand" onClick={closeSidebar}>
          <span className="brand-mark">
            <GraduationCap size={22} aria-hidden="true" />
          </span>
          PathWise
        </NavLink>
        <div className="role-tag">{ROLE_NAMES[user.role]}</div>

        <nav className="sidebar-nav">
          {groups.map((group) => (
            <div key={group.label}>
              <div className="nav-section-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
                    onClick={closeSidebar}
                  >
                    <Icon size={19} aria-hidden="true" />
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="nav-link" onClick={handleLogout}>
            <LogOut size={19} aria-hidden="true" />
            Log out
          </button>
        </div>
      </aside>

      {/* Dark overlay behind the sidebar on small screens */}
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={closeSidebar} />

      {/* ---------- Main area ---------- */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn menu-toggle"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <h2 className="topbar-title">{pageTitle}</h2>
          </div>

          <div className="topbar-right">
            {/* Light / dark mode */}
            <ThemeToggle />

            {/* Notifications */}
            <div className="notif-wrapper" ref={notifRef}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setNotifOpen((open) => !open)}
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notifOpen}
              >
                <Bell size={19} />
                {unreadCount > 0 && <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </button>

              {notifOpen && (
                <div className="notif-panel">
                  <div className="notif-panel-header">
                    <span>Notifications</span>
                    {unreadCount > 0 && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={handleMarkAllRead}>
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="notif-list">
                    {notifications.length === 0 ? (
                      <div className="empty-state" style={{ padding: '1.5rem 1rem' }}>
                        <p className="mb-0">You have no notifications.</p>
                      </div>
                    ) : (
                      notifications.slice(0, 20).map((notification) => (
                        <button
                          key={notification.id}
                          type="button"
                          className={`notif-item ${notification.read ? '' : 'unread'}`}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <span className="notif-dot" />
                          <span>
                            <span className="notif-text">{notification.message}</span>
                            <span className="notif-time" style={{ display: 'block' }}>
                              {formatDateTime(notification.createdAt)}
                            </span>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Logged-in user */}
            <div className="user-chip">
              <Avatar name={user.name} />
              <div className="user-chip-text">
                <div className="user-chip-name">{user.name}</div>
                <div className="user-chip-role">{user.role}</div>
              </div>
            </div>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}