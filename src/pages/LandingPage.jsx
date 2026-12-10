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
      <section className="hero-section" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="hero-eyebrow-row">
            <span className="hero-pill">
              <span className="hero-pill-dot" aria-hidden="true" />
              <span>CAMPUS CARPOOLING</span>
            </span>
            <span className="hero-phase-tag">Marketplace in development</span>
          </div>

          <h1 id="hero-title" className="hero-headline">
            Shared campus rides,{' '}
            <span className="hero-headline-gradient">built for students.</span>
          </h1>

          <p className="hero-subtitle">
            RideMate is an upcoming student ride-sharing board designed around university schedules, trusted campus communities, and clear trip coordination.
          </p>

          <div className="hero-actions">
            <Button size="lg" onClick={() => navigate(user ? '/app' : '/signup')}>
              {user ? 'Go to my account' : 'Create an account'}
            </Button>
            <div className="hero-board-links">
              <Link className="hero-ghost-link" to="/offers">
                Ride offers <span aria-hidden="true">→</span>
              </Link>
              <Link className="hero-ghost-link" to="/requests">
                Ride requests <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {!configured && (
            <div className="hero-config-banner" role="status">
              <span className="config-banner-dot" aria-hidden="true" />
              <span>
                Backend not connected yet — add your Supabase URL and anon key to <code>.env.local</code> to enable sign in.
              </span>
            </div>
          )}

          <p className="hero-footnote">
            <span className="footnote-dot" aria-hidden="true" />
            <span>Authentication foundation ready · Listings launch in Phase 2</span>
          </p>
        </div>

        <div className="hero-visual" aria-label="Illustrative campus route concept">
          <div className="route-stage">
            <div className="route-stage-grid" aria-hidden="true" />
            <div className="route-stage-glow" aria-hidden="true" />

            <div className="route-stage-header">
              <div className="route-stage-title">
                <span className="stage-dot" aria-hidden="true" />
                <span>Route concept</span>
              </div>
              <span className="illustrative-badge">Illustrative only</span>
            </div>

            <div className="route-canvas" aria-hidden="true">
              <svg
                className="route-svg"
                viewBox="0 0 460 280"
                preserveAspectRatio="none"
                fill="none"
              >
                <defs>
                  <linearGradient id="heroRouteGrad" x1="48" y1="220" x2="412" y2="62" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="52%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#2dd4bf" />
                  </linearGradient>
                </defs>
                <path
                  d="M48 214 C 128 212, 152 104, 230 142 C 306 178, 336 72, 412 66"
                  stroke="rgba(255, 255, 255, 0.08)"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                />
                <path
                  d="M48 214 C 128 212, 152 104, 230 142 C 306 178, 336 72, 412 66"
                  stroke="url(#heroRouteGrad)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>

              <div className="route-node node-origin">
                <span className="node-halo" />
                <span className="node-center" />
                <div className="node-chip chip-origin">
                  <span className="chip-kicker">START</span>
                  <span className="chip-name">Neighborhood</span>
                </div>
              </div>

              <div className="route-hub">
                <div className="hub-ring" />
                <div className="hub-core">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 17C7.5 17 9 7 13.5 7C17 7 16.5 15 20 15"
                      stroke="white"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <circle cx="4.5" cy="17" r="2" fill="white" />
                    <circle cx="20" cy="15" r="2" fill="#67e8f9" />
                  </svg>
                </div>
              </div>

              <div className="route-node node-dest">
                <span className="node-halo" />
                <span className="node-center" />
                <div className="node-chip chip-dest">
                  <span className="chip-kicker">DESTINATION</span>
                  <span className="chip-name">Main Campus</span>
                </div>
              </div>
            </div>

            <div className="route-stage-footer">
              <span>Preview artwork · Not a live listing</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
