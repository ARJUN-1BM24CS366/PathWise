// src/main.jsx
// ---------------------------------------------------------------------------
// Entry point of the PathWise app.
//
// Provider order (outer -> inner):
//   BrowserRouter  - routing (useNavigate, Link, Routes ...)
//   ThemeProvider  - light / dark theme (useTheme)
//   ToastProvider  - toast notifications (useToast)
//   AuthProvider   - simulated login state (useAuth); also seeds localStorage
//   App            - the route table (see App.jsx)
//
// theme.css must be imported AFTER index.css so its dark-mode overrides win.
// ---------------------------------------------------------------------------

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import './theme.css';
import App from './App.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
);