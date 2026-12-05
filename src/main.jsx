// src/main.jsx
// ---------------------------------------------------------------------------
// Entry point of the PathWise app.
//
// Provider order (outer -> inner):
//   BrowserRouter  - routing (useNavigate, Link, Routes ...)
//   ToastProvider  - toast notifications (useToast)
//   AuthProvider   - simulated login state (useAuth); also seeds localStorage
//   App            - the route table (see App.jsx)
// ---------------------------------------------------------------------------

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>
);