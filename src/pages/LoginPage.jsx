// src/pages/LoginPage.jsx
// ---------------------------------------------------------------------------
// Login page (route "/login").
//
// - Validates the form, then calls login() from AuthContext.
// - Shows the demo accounts with a "Use" button that fills in the form.
// - After login: returns to the page the user originally wanted (if their
//   role may open it), otherwise goes to their own dashboard.
//
// DEMONSTRATION ONLY: authentication is simulated in the browser and is not
// production-secure.
// ---------------------------------------------------------------------------

import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap, LogIn, ShieldCheck, Sparkles, CalendarCheck, Network } from 'lucide-react';
import { useAuth, getHomePath, isValidEmail } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Input, Checkbox, Alert, Badge } from '../components/ui';
import { DEMO_CREDENTIALS } from '../data/demoData';

const ASIDE_POINTS = [
  { icon: Sparkles, text: 'Career recommendations based on your real data' },
  { icon: CalendarCheck, text: 'Book and track counselling appointments' },
  { icon: Network, text: 'Full UML system design inside the app' },
];

const ROLE_BADGE = { student: 'primary', counsellor: 'info', admin: 'warning' };

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
    setFormError('');
  };

  // Fills the form with one of the demo accounts.
  const useDemoAccount = (account) => {
    setForm({ email: account.email, password: account.password });
    setErrors({});
    setFormError('');
  };

  // Returns an object of field errors (empty object = valid).
  const validate = () => {
    const newErrors = {};
    if (!form.email.trim()) newErrors.email = 'Please enter your email.';
    else if (!isValidEmail(form.email)) newErrors.email = 'Please enter a valid email address.';
    if (!form.password) newErrors.password = 'Please enter your password.';
    return newErrors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const result = login(form.email, form.password);
    if (!result.success) {
      setFormError(result.error);
      return;
    }

    toast.success(`Welcome back, ${result.user.name}!`);

    // Go back to the page the user wanted, but only if their role may open it.
    const home = getHomePath(result.user.role);
    const wanted = location.state && location.state.from ? location.state.from.pathname : '';
    const allowed = wanted && (wanted === '/system-design' || wanted === home || wanted.startsWith(`${home}/`));
    navigate(allowed ? wanted : home, { replace: true });
  };

  return (
    <div className="auth-page">
      {/* ---------- Left panel (large screens only) ---------- */}
      <aside className="auth-aside">
        <Link to="/" className="public-brand" style={{ color: '#fff', marginBottom: '2rem' }}>
          <span className="brand-mark">
            <GraduationCap size={22} aria-hidden="true" />
          </span>
          PathWise
        </Link>
        <h2>Welcome back</h2>
        <p>Log in to continue your career journey, review your results or manage your counselling sessions.</p>
        <div className="auth-points">
          {ASIDE_POINTS.map((point) => {
            const Icon = point.icon;
            return (
              <div key={point.text} className="auth-point">
                <Icon size={20} aria-hidden="true" />
                {point.text}
              </div>
            );
          })}
        </div>
      </aside>

      {/* ---------- Form ---------- */}
      <main className="auth-main">
        <div className="auth-card">
          <h1>Log in</h1>
          <p className="text-muted mb-3">Enter your account details to continue.</p>

          {formError && (
            <Alert variant="danger" className="mb-2">
              {formError}
            </Alert>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <Input
              label="Email"
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              error={errors.email}
              required
            />
            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Your password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              required
            />
            <div className="mb-2">
              <Checkbox
                label="Show password"
                checked={showPassword}
                onChange={(event) => setShowPassword(event.target.checked)}
              />
            </div>
            <Button type="submit" icon={LogIn} block size="lg">
              Log in
            </Button>
          </form>

          <p className="auth-footer-text mb-0">
            New student? <Link to="/register">Create an account</Link>
          </p>

          {/* ---------- Demo accounts ---------- */}
          <div className="demo-box">
            <div className="demo-box-title">
              <ShieldCheck size={14} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 6 }} />
              Demo accounts
            </div>
            {DEMO_CREDENTIALS.map((account) => (
              <div key={account.role} className="demo-row">
                <div style={{ minWidth: 0 }}>
                  <Badge variant={ROLE_BADGE[account.role]}>{account.label}</Badge>
                  <div className="text-small text-muted truncate" style={{ marginTop: 4 }}>
                    {account.email} / {account.password}
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => useDemoAccount(account)}>
                  Use
                </Button>
              </div>
            ))}
            <p className="demo-note">
              Demonstration only: accounts are stored in this browser and the login is simulated, so it is not
              production-secure authentication.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}