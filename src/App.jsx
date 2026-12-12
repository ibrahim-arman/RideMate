import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import RequireAuth from './components/auth/RequireAuth';
import { SiteLayout } from './components/layout/SiteLayout';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import AccountHome from './pages/AccountHome';
import TrustCenter from './pages/TrustCenter';
import RideBoardPage from './pages/RideBoardPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <SiteLayout>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/offers" element={<RideBoardPage type="offers" />} />
              <Route path="/requests" element={<RideBoardPage type="requests" />} />
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/signup" element={<AuthPage mode="signup" />} />
              <Route element={<RequireAuth />}>
                <Route path="/app" element={<AccountHome />} />
                <Route path="/trust" element={<TrustCenter />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </SiteLayout>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
