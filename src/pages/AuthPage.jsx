import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import './AuthPage.css';

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { signIn, signUp, configured, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!event.currentTarget.reportValidity()) return;
    const normalizedEmail = email.trim();
    if (isSignup && fullName.trim().length < 2) return setError('Enter your name (at least 2 characters).');
    if (password.length < 8) return setError('Use a password with at least 8 characters.');
    if (isSignup && password !== confirmPassword) return setError('The passwords do not match.');

    setBusy(true);
    try {
      if (isSignup) {
        const { user, session } = await signUp({ fullName, email: normalizedEmail, password });
        if (session) navigate('/app', { replace: true });
        else if (user) setSuccess('Account created. Check your inbox for the confirmation link, then log in.');
        else setSuccess('If confirmation is enabled, check your inbox to finish creating your account.');
      } else {
        await signIn({ email: normalizedEmail, password });
        const destination = location.state?.from?.pathname || '/app';
        navigate(destination, { replace: true });
      }
    } catch (requestError) {
      setError(requestError.message || 'We could not complete that request. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-card-heading"><span className="auth-mark" aria-hidden="true">R</span><p className="auth-eyebrow">WELCOME TO RIDEMATE</p><h1 id="auth-title">{isSignup ? 'Create your account' : 'Welcome back'}</h1><p>{isSignup ? 'Start with your name and email. You can complete your student profile later.' : 'Log in to continue to your RideMate account.'}</p></div>
        {!configured && <div className="auth-config-alert" role="status"><strong>Supabase is not configured.</strong><span>Copy .env.example to .env.local, add your project URL and anon key, then restart Vite.</span></div>}
        {loading && <p className="auth-session-status" role="status">Checking your current session…</p>}
        <form onSubmit={handleSubmit} noValidate>
          {isSignup && <div className="auth-field"><label htmlFor="full-name">Full name</label><input id="full-name" name="name" type="text" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={2} maxLength={80} /></div>}
          <div className="auth-field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
          <div className="auth-field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} aria-describedby={isSignup ? 'password-hint' : undefined} />{isSignup && <span id="password-hint" className="auth-field-hint">At least 8 characters.</span>}</div>
          {isSignup && <div className="auth-field"><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" name="confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={8} /></div>}
          {error && <p className="auth-message auth-error" role="alert">{error}</p>}
          {success && <p className="auth-message auth-success" role="status">{success}</p>}
          <Button type="submit" size="lg" className="auth-submit" loading={busy} disabled={!configured || loading}>{isSignup ? 'Create account' : 'Log in'}</Button>
        </form>
        <p className="auth-switch">{isSignup ? 'Already have an account?' : 'New to RideMate?'} <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Log in' : 'Create an account'}</Link></p>
        {isSignup && <p className="auth-domain-note">University email restrictions must be enforced by the server before launch. Signup is currently open to any email accepted by the configured Supabase project.</p>}
      </section>
    </main>
  );
}
