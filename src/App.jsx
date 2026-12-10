import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import RequireAuth from './components/auth/RequireAuth';
import { SiteLayout } from './components/layout/SiteLayout';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import AccountHome from './pages/AccountHome';
import TrustCenter from './pages/TrustCenter';
import NotFoundPage from './pages/NotFoundPage';

function BoardPlaceholder({ label }) {
  return (
    <main style={{ maxWidth: '1160px', margin: '0 auto', padding: '80px 24px', minHeight: '60vh' }}>
      <p style={{ color: 'var(--accent)', fontSize: '12px', fontFamily: 'var(--font-mono)', letterSpacing: '0.1em' }}>
        PUBLIC RIDE BOARD
      </p>
      <h1 style={{ fontSize: 'var(--text-2xl)', marginTop: '8px' }}>{label}</h1>
      <p style={{ color: 'var(--text-muted)', marginTop: '12px' }}>
        This page will be built right after you review the navbar and hero.
      </p>
    </main>
  );
}

export default function App() {
  return <AuthProvider><BrowserRouter><SiteLayout><Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/offers" element={<BoardPlaceholder label="Ride Offers" />} />
    <Route path="/requests" element={<BoardPlaceholder label="Ride Requests" />} />
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/signup" element={<AuthPage mode="signup" />} />
    <Route element={<RequireAuth />}>
      <Route path="/app" element={<AccountHome />} />
      <Route path="/trust" element={<TrustCenter />} />
    </Route>
    <Route path="*" element={<NotFoundPage />} />
  </Routes></SiteLayout></BrowserRouter></AuthProvider>;
}
