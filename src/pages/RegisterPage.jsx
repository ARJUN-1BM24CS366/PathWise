// src/pages/RegisterPage.jsx
// ---------------------------------------------------------------------------
// Student registration page (route "/register").
//
// - Validates the form, then calls register() from AuthContext, which creates
//   the student account and an empty profile and logs the student in.
// - Only STUDENT accounts can be created here.
//
// DEMONSTRATION ONLY: the account is stored in this browser's localStorage
// and the password is stored in plain text, so this is not production-secure
// authentication.
// ---------------------------------------------------------------------------

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, UserPlus, ClipboardCheck, Sparkles, TrendingUp } from 'lucide-react';
import { useAuth, getHomePath, isValidEmail, isValidPhone, MIN_PASSWORD_LENGTH } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Input, Checkbox, Alert } from '../components/ui';

const ASIDE_POINTS = [
  { icon: ClipboardCheck, text: 'Take the aptitude and personality assessment' },
  { icon: Sparkles, text: 'Get career recommendations explained step by step' },
  { icon: TrendingUp, text: 'Track your career preparation progress' },
];

const EMPTY_FORM = { name: '', email: '', phone: '', password: '', confirmPassword: '' };

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
    setFormError('');
  };

  // Returns an object of field errors (empty object = valid).
  const validate = () => {
    const newErrors = {};

    if (form.name.trim().length < 2) newErrors.name = 'Please enter your full name.';

    if (!form.email.trim()) newErrors.email = 'Please enter your email.';
    else if (!isValidEmail(form.email)) newErrors.email = 'Please enter a valid email address.';

    if (form.phone.trim() && !isValidPhone(form.phone)) {
      newErrors.phone = 'Phone number must be 10 digits.';
    }

    if (!form.password) newErrors.password = 'Please choose a password.';
    else if (form.password.length < MIN_PASSWORD_LENGTH) {
      newErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }

    if (!form.confirmPassword) newErrors.confirmPassword = 'Please confirm your password.';
    else if (form.confirmPassword !== form.password) newErrors.confirmPassword = 'Passwords do not match.';

    return newErrors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const result = register({
      name: form.name,
      email: form.email,
      phone: form.phone,
      password: form.password,
    });

    if (!result.success) {
      // An email that is already registered belongs under the email field.
      if (result.error.toLowerCase().includes('email')) {
        setErrors({ email: result.error });
      } else {
        setFormError(result.error);
      }
      return;
    }

    toast.success(`Welcome to PathWise, ${result.user.name}! Complete your profile to get started.`);
    navigate(getHomePath(result.user.role), { replace: true });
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
        <h2>Start your career journey</h2>
        <p>Create a free student account and discover the careers that fit your marks, interests and strengths.</p>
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
          <h1>Create your account</h1>
          <p className="text-muted mb-3">Student registration takes less than a minute.</p>

          {formError && (
            <Alert variant="danger" className="mb-2">
              {formError}
            </Alert>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <Input
              label="Full name"
              name="name"
              placeholder="Your full name"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              error={errors.name}
              required
            />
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
              label="Phone number"
              name="phone"
              type="tel"
              placeholder="10-digit mobile number (optional)"
              autoComplete="tel"
              value={form.phone}
              onChange={handleChange}
              error={errors.phone}
            />
            <div className="form-row">
              <Input
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                error={errors.password}
                required
              />
              <Input
                label="Confirm password"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={handleChange}
                error={errors.confirmPassword}
                required
              />
            </div>
            <div className="mb-2">
              <Checkbox
                label="Show passwords"
                checked={showPassword}
                onChange={(event) => setShowPassword(event.target.checked)}
              />
            </div>
            <Button type="submit" icon={UserPlus} block size="lg">
              Create account
            </Button>
          </form>

          <p className="auth-footer-text mb-0">
            Already have an account? <Link to="/login">Log in</Link>
          </p>

          <p className="demo-note text-center" style={{ marginTop: '1rem' }}>
            Demonstration only: your account is stored in this browser and the password is kept in plain text, so
            this is not production-secure authentication. Do not use a real password.
          </p>
        </div>
      </main>
    </div>
  );
}