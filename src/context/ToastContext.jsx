// src/context/ToastContext.jsx
// ---------------------------------------------------------------------------
// Toast notifications for PathWise.
//
// Usage in any component:
//   import { useToast } from '../context/ToastContext';
//   const toast = useToast();
//   toast.success('Profile saved');
//   toast.error('Something went wrong');
//   toast.info('Heads up');
//   toast.warning('Please check your input');
//
// <ToastProvider> must wrap the app (done in main.jsx). The CSS classes used
// below (toast-container, toast, toast-success, ...) are defined in index.css.
// ---------------------------------------------------------------------------

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

const TOAST_DURATION = 4000; // milliseconds before a toast closes itself
const MAX_TOASTS = 4; // the oldest toast is dropped when more than this are open

const TOAST_ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertTriangle,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef({}); // toast id -> timeout id
  const counter = useRef(0); // used to give every toast a unique id

  // Closes one toast immediately.
  const dismiss = useCallback((id) => {
    clearTimeout(timers.current[id]);
    delete timers.current[id];
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  // Opens a toast and schedules it to close. Returns the toast id.
  const show = useCallback(
    (message, type = 'info', duration = TOAST_DURATION) => {
      counter.current += 1;
      const id = counter.current;
      setToasts((current) => [...current, { id, message, type }].slice(-MAX_TOASTS));
      timers.current[id] = setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss]
  );

  // Clear any pending timers when the provider is removed.
  useEffect(() => {
    const pending = timers.current;
    return () => {
      Object.values(pending).forEach((timerId) => clearTimeout(timerId));
    };
  }, []);

  // The object handed to useToast(). It is memoised, so its identity never
  // changes and components can safely list it in useEffect dependencies.
  const api = useMemo(
    () => ({
      show,
      dismiss,
      success: (message) => show(message, 'success'),
      error: (message) => show(message, 'error'),
      info: (message) => show(message, 'info'),
      warning: (message) => show(message, 'warning'),
    }),
    [show, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      <div className="toast-container" role="status" aria-live="polite">
        {toasts.map((toast) => {
          const Icon = TOAST_ICONS[toast.type] || Info;
          return (
            <div key={toast.id} className={`toast toast-${toast.type}`}>
              <Icon size={20} className="toast-icon" aria-hidden="true" />
              <span className="toast-message">{toast.message}</span>
              <button
                type="button"
                className="toast-close"
                onClick={() => dismiss(toast.id)}
                aria-label="Close notification"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

// Hook used by pages and components to show toasts.
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used inside <ToastProvider>.');
  }
  return context;
}