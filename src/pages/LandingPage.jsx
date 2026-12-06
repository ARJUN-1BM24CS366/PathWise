// src/pages/LandingPage.jsx
// ---------------------------------------------------------------------------
// Public home page (route "/").
// Sections: navbar (with the light/dark toggle), hero, features, how it
// works, call to action, footer.
// The numbers in the hero panel are read from the data files, so they always
// match what the app really contains.
// ---------------------------------------------------------------------------

import {
  GraduationCap,
  ClipboardCheck,
  Sparkles,
  CalendarCheck,
  TrendingUp,
  Users,
  Network,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth, getHomePath } from '../context/AuthContext';
import { ThemeToggle } from '../context/ThemeContext';
import { Button } from '../components/ui';
import { CAREERS, APTITUDE_DIMENSIONS, PERSONALITY_TRAITS } from '../data/careers';
import { ASSESSMENT_COUNTS } from '../data/questions';

const FEATURES = [
  {
    icon: ClipboardCheck,
    title: 'Aptitude & Personality Assessment',
    text: 'Answer short questions that measure your reasoning, numerical, verbal and spatial ability along with your personality traits.',
  },
  {
    icon: Sparkles,
    title: 'Personalised Career Recommendations',
    text: 'Your marks, interests, skills and assessment scores are combined into a suitability percentage for each career, with a clear explanation.',
  },
  {
    icon: CalendarCheck,
    title: 'Book Expert Counselling',
    text: 'Choose a counsellor, request a slot and follow the appointment from request to completed session.',
  },
  {
    icon: TrendingUp,
    title: 'Track Your Preparation',
    text: 'Pick a career goal and tick off milestones such as courses, projects and certifications as you complete them.',
  },
  {
    icon: Users,
    title: 'Dashboards for Every Role',
    text: 'Students, counsellors and administrators each get their own tools, from reviewing student results to managing careers and courses.',
  },
  {
    icon: Network,
    title: 'System Design Included',
    text: 'The Class, Use Case, Activity, Sequence and State diagrams of PathWise are rendered inside the app itself.',
  },
];

const STEPS = [
  { title: 'Create your account', text: 'Register as a student in less than a minute.' },
  { title: 'Build your profile', text: 'Add your marks, interests and skills.' },
  { title: 'Take the assessment', text: 'Complete the aptitude and personality questions.' },
  { title: 'Get guidance', text: 'See your recommendations and book a counsellor.' },
];

export default function LandingPage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div>
      {/* ---------- Navbar ---------- */}
      <header className="public-nav">
        <div className="public-nav-inner">
          <Link to="/" className="public-brand">
            <span className="brand-mark">
              <GraduationCap size={22} aria-hidden="true" />
            </span>
            PathWise
          </Link>

          <nav className="public-nav-links" aria-label="Public navigation">
            <a href="#features" className="btn btn-ghost btn-sm">
              Features
            </a>
            <a href="#how-it-works" className="btn btn-ghost btn-sm">
              How it works
            </a>
            <ThemeToggle />
            {isAuthenticated ? (
              <Button to={getHomePath(user.role)} size="sm">
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button to="/login" variant="secondary" size="sm">
                  Log in
                </Button>
                <Button to="/register" size="sm">
                  Get Started
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="hero-inner">
          <div>
            <h1>
              Find the career that <span>fits you</span>
            </h1>
            <p>
              PathWise helps school and college students discover suitable career paths using their academic
              performance, interests, skills, aptitude and personality, and connects them with counsellors for
              one-to-one guidance.
            </p>
            <div className="hero-actions">
              {isAuthenticated ? (
                <Button to={getHomePath(user.role)} size="lg" icon={ArrowRight}>
                  Go to your dashboard
                </Button>
              ) : (
                <>
                  <Button to="/register" size="lg" icon={ArrowRight}>
                    Get started free
                  </Button>
                  <Button to="/login" variant="secondary" size="lg">
                    Log in
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="hero-panel">
            <h3>What PathWise looks at</h3>
            <div className="hero-stat-row">
              <span>Careers matched</span>
              <strong>{CAREERS.length}</strong>
            </div>
            <div className="hero-stat-row">
              <span>Assessment questions</span>
              <strong>{ASSESSMENT_COUNTS.total}</strong>
            </div>
            <div className="hero-stat-row">
              <span>Aptitude areas</span>
              <strong>{APTITUDE_DIMENSIONS.length}</strong>
            </div>
            <div className="hero-stat-row">
              <span>Personality traits</span>
              <strong>{PERSONALITY_TRAITS.length}</strong>
            </div>
            <div className="hero-stat-row">
              <span>User roles</span>
              <strong>3</strong>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="features" className="landing-section">
        <div className="section-heading">
          <h2>Everything a student needs to plan a career</h2>
          <p>From self-discovery to counselling and preparation, in one place.</p>
        </div>
        <div className="features-grid">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className="card card-hover feature-card">
                <div className="feature-icon">
                  <Icon size={26} aria-hidden="true" />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <div className="landing-section-alt">
        <section id="how-it-works" className="landing-section">
          <div className="section-heading">
            <h2>How it works</h2>
            <p>Four simple steps from sign-up to personalised guidance.</p>
          </div>
          <div className="steps-grid">
            {STEPS.map((step, index) => (
              <div key={step.title} className="step">
                <div className="step-number">{index + 1}</div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ---------- Call to action ---------- */}
      <section className="landing-section text-center">
        <div className="hero-banner">
          <h2>Ready to explore your future?</h2>
          <p style={{ marginBottom: '1.25rem' }}>
            Create a free student account, or use the demo accounts on the login page to explore every role.
          </p>
          <div className="flex justify-center flex-wrap gap-1">
            {isAuthenticated ? (
              <Button to={getHomePath(user.role)} variant="secondary" size="lg">
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button to="/register" variant="secondary" size="lg">
                  Create an account
                </Button>
                <Button to="/login" variant="ghost" size="lg" style={{ color: '#fff' }}>
                  Try a demo account
                </Button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="public-footer">
        <div>PathWise – Career Guidance Management System | SIH1666 | Object-Oriented Modelling and Design project</div>
        <div style={{ marginTop: '0.35rem', fontSize: '0.8rem', opacity: 0.8 }}>
          This is a frontend-only demonstration. All data is stored in your browser and the login is simulated,
          so it is not production-secure authentication.
        </div>
      </footer>
    </div>
  );
}