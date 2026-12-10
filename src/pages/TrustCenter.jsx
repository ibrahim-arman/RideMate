import React from 'react';
import './TrustCenter.css';

export default function TrustCenter() {
  return (
    <main className="setup-gate" aria-labelledby="setup-title">
      <section className="setup-card">
        <div className="setup-mark" aria-hidden="true">R</div>
        <p className="setup-eyebrow">RIDEMATE · TRUST & COMMUNICATION</p>
        <h1 id="setup-title">Backend setup required</h1>
        <p className="setup-copy">
          Messaging, verification, and safety reports are not connected to an authenticated backend in this build.
          They are unavailable until Supabase auth, the canonical ride-match schema, and access policies are integrated and tested.
        </p>
        <div className="setup-status" role="status"><span aria-hidden="true">i</span><span>No demo conversations or admin controls are being shown.</span></div>
        <h2>Before enabling these features</h2>
        <ul>
          <li>Connect student sign-in and the existing ride-match records.</li>
          <li>Apply reviewed row-level security and private document storage policies.</li>
          <li>Pass two-account messaging, privacy, and reporting tests.</li>
        </ul>
        <p className="setup-doc-note">See README.md for setup and deployment notes.</p>
      </section>
    </main>
  );
}

