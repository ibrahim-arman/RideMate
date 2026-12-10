import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import './LandingPage.css';

export default function LandingPage() {
  const { user, configured } = useAuth();
  const navigate = useNavigate();
  return (
    <main className="landing-page">
      <section className="landing-hero">
        <div className="landing-copy">
          <div className="landing-kicker"><span /> CAMPUS RIDES, TOGETHER</div>
          <h1>Your campus.<br /><span>Your route.</span><br />Your RideMate.</h1>
          <p>We’re building a simpler way for university students to coordinate shared rides around campus life.</p>
          <div className="landing-actions"><Button size="lg" onClick={() => navigate(user ? '/app' : '/signup')}>{user ? 'Go to my account' : 'Get started'}</Button><Link to="/styleguide">Explore the styleguide <span aria-hidden="true">→</span></Link></div>
          {!configured && <p className="backend-note" role="status">Connect a Supabase project to enable account creation and sign in.</p>}
          <div className="landing-trust"><span aria-hidden="true">✓</span> Built for student communities</div>
        </div>
        <div className="landing-art" aria-hidden="true"><div className="art-sun"/><div className="art-route route-one"/><div className="art-route route-two"/><div className="art-pin pin-one">●</div><div className="art-pin pin-two">●</div><div className="art-car"><span>R</span></div><div className="art-label label-campus">CAMPUS</div><div className="art-label label-home">YOUR NEIGHBORHOOD</div><div className="art-leaf leaf-one"/><div className="art-leaf leaf-two"/></div>
      </section>
      <section className="landing-values" aria-label="RideMate values"><article><span className="value-icon">01</span><h2>Made for campus</h2><p>Planned around the routes and routines students already share.</p></article><article><span className="value-icon">02</span><h2>Clear plans</h2><p>Ride details and communication are part of the product roadmap.</p></article><article><span className="value-icon">03</span><h2>Community first</h2><p>Built with student needs at the center as the marketplace takes shape.</p></article></section>
    </main>
  );
}
