import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import './AccountHome.css';

export default function AccountHome() {
  const { user } = useAuth();
  const fullName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Student';

  return (
    <main className="account-page">
      <p className="account-eyebrow">YOUR RIDEMATE ACCOUNT</p>
      <h1>Welcome, {fullName}</h1>
      <p className="account-intro">
        Your account is signed in and ready for the upcoming student profile and ride board.
      </p>

      <Card className="account-card">
        <span className="account-status-dot" aria-hidden="true" />
        <div>
          <strong>Authenticated session active</strong>
          <p>{user?.email}</p>
        </div>
      </Card>

      <div className="phase-next">
        <span className="phase-tag">IN DEVELOPMENT</span>
        <h2>Next: student profile &amp; ride matching</h2>
        <p>
          The RideMate marketplace is still being built. Ride listings and matching arrive in upcoming phases—this page confirms your account is signed in and does not show sample rides.
        </p>
        <div className="account-links">
          <Link to="/offers">Browse ride offers →</Link>
          <Link to="/requests">Browse ride requests →</Link>
          <Link to="/trust">Trust &amp; communication status →</Link>
        </div>
      </div>
    </main>
  );
}
