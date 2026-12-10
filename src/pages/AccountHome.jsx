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
      <p className="account-intro">Your account is signed in and ready for the student profile and ride board.</p>
      <Card className="account-card"><span className="account-status-dot"/><div><strong>Account created</strong><p>{user?.email}</p></div></Card>
      <div className="phase-next"><h2>Next: complete your student profile</h2><p>Ride listings and matching will be added in Phase 2. This page confirms your account is authenticated; it does not show sample rides.</p><Link to="/styleguide">Review the RideMate styleguide →</Link></div>
    </main>
  );
}
