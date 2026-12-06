// src/context/ThemeContext.jsx
// ---------------------------------------------------------------------------
// Light / dark theme for PathWise.
//
//   ThemeProvider - keeps the current theme and sets data-theme on <html>
//                   (theme.css reads that attribute)
//   useTheme()    - { theme, isDark, setTheme, toggleTheme }
//   ThemeToggle   - a sun/moon button for the navbar and the topbar
//
// First visit: follows the operating system setting. The choice is saved
// in localStorage ("pathwise_theme") only after the user clicks the toggle.
//
// This is the one place besides services/storage.js that touches
// localStorage, so that "Reset demo data" does not change the theme.
// ---------------------------------------------------------------------------

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const THEME_KEY = 'pathwise_theme';

const ThemeContext = createContext(null);

// The saved choice, or the operating system preference if nothing is saved.
const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch (error) {
    console.error('PathWise: could not read the saved theme', error);
  }
  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : 'light';
};

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);

  // Runs before the browser paints, so the page never flashes the wrong theme.
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Changes the theme and remembers the choice.
  const setTheme = useCallback((next) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (error) {
      console.error('PathWise: could not save the theme', error);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const value = useMemo(
    () => ({ theme, isDark: theme === 'dark', setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// Hook used by components that need to read or change the theme.
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside <ThemeProvider>.');
  }
  return context;
}

// A round sun/moon button. Uses the same "icon-btn" style as the other topbar buttons.
export function ThemeToggle({ className = '' }) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button type="button" className={`icon-btn ${className}`.trim()} onClick={toggleTheme} aria-label={label} title={label}>
      {isDark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}