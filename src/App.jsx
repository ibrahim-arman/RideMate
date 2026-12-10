import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import RequireAuth from './components/auth/RequireAuth';
import { SiteLayout } from './components/layout/SiteLayout';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import AccountHome from './pages/AccountHome';
import TrustCenter from './pages/TrustCenter';
import StyleGuide from './pages/StyleGuide';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return <AuthProvider><BrowserRouter><SiteLayout><Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/signup" element={<AuthPage mode="signup" />} />
    <Route path="/styleguide" element={<StyleGuide />} />
    <Route element={<RequireAuth />}>
      <Route path="/app" element={<AccountHome />} />
      <Route path="/trust" element={<TrustCenter />} />
    </Route>
    <Route path="*" element={<NotFoundPage />} />
  </Routes></SiteLayout></BrowserRouter></AuthProvider>;
}
