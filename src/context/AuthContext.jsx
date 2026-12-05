// src/context/AuthContext.jsx
// ---------------------------------------------------------------------------
// Simulated authentication for PathWise.
//
// DEMONSTRATION ONLY: accounts and passwords live in browser localStorage in
// plain text. This is NOT production-secure authentication. A real system
// would verify credentials on a server and never store plain-text passwords.
//
// Usage in any component:
//   import { useAuth } from '../context/AuthContext';
//   const { user, login, logout } = useAuth();
//
// The `user` object is the logged-in account WITHOUT its password,
// or null when nobody is logged in.
//
// <AuthProvider> must wrap the app (done in main.jsx). It also seeds
// localStorage with the demo data on first run via initStorage().
// ---------------------------------------------------------------------------

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  initStorage,
  getUserById,
  getUserByEmail,
  addUser,
  updateUser,
  saveProfile,
  createEmptyProfile,
  addNotification,
  getSessionUserId,
  setSessionUserId,
  clearSessionUser,
} from '../services/storage';

const AuthContext = createContext(null);

// ---------- Shared helpers (also used by the Login and Register pages) ----------

export const MIN_PASSWORD_LENGTH = 6;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (email) => EMAIL_PATTERN.test(String(email || '').trim());

// A phone number is optional; if given it must be exactly 10 digits.
export const isValidPhone = (phone) => /^\d{10}$/.test(String(phone || '').replace(/\s+/g, ''));

// The home page of each role (used after login and by the role guards).
export const getHomePath = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'counsellor') return '/counsellor';
  return '/student';
};

// Returns a copy of the user record without the password.
const toSafeUser = (user) => {
  if (!user) return null;
  const safeUser = { ...user };
  delete safeUser.password;
  return safeUser;
};

// Fields that profile editing must never change.
const PROTECTED_FIELDS = ['id', 'role', 'status', 'password', 'createdAt'];

const fail = (error) => ({ success: false, error });

// ---------- Provider ----------

export function AuthProvider({ children }) {
  // Runs once on first render: seed localStorage, then restore the saved session.
  const [user, setUser] = useState(() => {
    initStorage();
    const savedId = getSessionUserId();
    const savedUser = savedId ? getUserById(savedId) : null;
    if (savedUser && savedUser.status === 'active') return toSafeUser(savedUser);
    if (savedId) clearSessionUser(); // the account was removed or deactivated
    return null;
  });

  // Logs in with an email and password.
  // Returns { success: true, user } or { success: false, error }.
  const login = useCallback((email, password) => {
    if (!String(email || '').trim() || !password) {
      return fail('Please enter your email and password.');
    }
    const account = getUserByEmail(email);
    if (!account || account.password !== password) {
      return fail('Invalid email or password.');
    }
    if (account.status !== 'active') {
      return fail('This account has been deactivated. Please contact the administrator.');
    }
    setSessionUserId(account.id);
    const safeUser = toSafeUser(account);
    setUser(safeUser);
    return { success: true, user: safeUser };
  }, []);

  // Registers a new STUDENT account and logs them in.
  // details: { name, email, password, phone }
  // Returns { success: true, user } or { success: false, error }.
  const register = useCallback((details) => {
    const name = String(details.name || '').trim();
    const email = String(details.email || '').trim().toLowerCase();
    const phone = String(details.phone || '').replace(/\s+/g, '');
    const password = details.password || '';

    if (name.length < 2) return fail('Please enter your full name.');
    if (!isValidEmail(email)) return fail('Please enter a valid email address.');
    if (phone && !isValidPhone(phone)) return fail('Phone number must be 10 digits.');
    if (password.length < MIN_PASSWORD_LENGTH) {
      return fail(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    if (getUserByEmail(email)) {
      return fail('An account with this email already exists. Please log in instead.');
    }

    const newUser = addUser({ name, email, password, phone, role: 'student', status: 'active' });
    saveProfile(createEmptyProfile(newUser.id, phone));
    addNotification(
      newUser.id,
      'Welcome to PathWise! Complete your profile and take the assessment to get career recommendations.',
      'success'
    );

    setSessionUserId(newUser.id);
    const safeUser = toSafeUser(newUser);
    setUser(safeUser);
    return { success: true, user: safeUser };
  }, []);

  // Logs out and clears the saved session.
  const logout = useCallback(() => {
    clearSessionUser();
    setUser(null);
  }, []);

  // Updates the logged-in user's own details (name, phone, bio, ...).
  // id, role, status, password and createdAt cannot be changed here.
  // Returns { success: true, user } or { success: false, error }.
  const updateCurrentUser = useCallback(
    (changes) => {
      if (!user) return fail('You are not logged in.');

      const allowed = { ...changes };
      PROTECTED_FIELDS.forEach((field) => delete allowed[field]);

      if (allowed.name !== undefined) {
        allowed.name = String(allowed.name).trim();
        if (allowed.name.length < 2) return fail('Please enter your full name.');
      }
      if (allowed.email !== undefined) {
        allowed.email = String(allowed.email).trim().toLowerCase();
        if (!isValidEmail(allowed.email)) return fail('Please enter a valid email address.');
        const owner = getUserByEmail(allowed.email);
        if (owner && owner.id !== user.id) return fail('That email is already used by another account.');
      }
      if (allowed.phone !== undefined) {
        allowed.phone = String(allowed.phone).replace(/\s+/g, '');
        if (allowed.phone && !isValidPhone(allowed.phone)) return fail('Phone number must be 10 digits.');
      }

      const updated = updateUser(user.id, allowed);
      if (!updated) return fail('Could not save your changes.');
      const safeUser = toSafeUser(updated);
      setUser(safeUser);
      return { success: true, user: safeUser };
    },
    [user]
  );

  // Changes the logged-in user's password after checking the current one.
  // Returns { success: true } or { success: false, error }.
  const changePassword = useCallback(
    (currentPassword, newPassword) => {
      if (!user) return fail('You are not logged in.');
      const account = getUserById(user.id);
      if (!account || account.password !== currentPassword) {
        return fail('Your current password is incorrect.');
      }
      if (String(newPassword || '').length < MIN_PASSWORD_LENGTH) {
        return fail(`New password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      }
      updateUser(user.id, { password: newPassword });
      return { success: true };
    },
    [user]
  );

  // Re-reads the logged-in user from localStorage (for example after an
  // Admin edits the account). Logs out if the account no longer exists
  // or has been deactivated.
  const refreshUser = useCallback(() => {
    const savedId = getSessionUserId();
    const latest = savedId ? getUserById(savedId) : null;
    if (!latest || latest.status !== 'active') {
      clearSessionUser();
      setUser(null);
      return;
    }
    setUser(toSafeUser(latest));
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      updateCurrentUser,
      changePassword,
      refreshUser,
    }),
    [user, login, register, logout, updateCurrentUser, changePassword, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook used by pages and components to read the login state and actions.
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return context;
}