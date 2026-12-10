import React, { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import './LandingPage.css';

const VALUE_ITEMS = [
  {
    num: '01',
    title: 'Made for campus',
    body: 'Planned around the routes and routines students already share.',
    tag: 'Campus routes',
  },
  {
    num: '02',
    title: 'Clear plans',
    body: 'Ride details and communication are part of the product roadmap.',
    tag: 'Roadmap',
  },
  {
    num: '03',
    title: 'Community first',
    body: 'Built with student needs at the center as the marketplace takes shape.',
    tag: 'Student focus',
  },
];

export default function LandingPage() {
  const { user, configured } = useAuth();
  const navigate = useNavigate();
  const pageRef = useRef(null);

  useEffect(() => {
    const root = pageRef.current;
    if (!root) return undefined;

    const revealEls = Array.from(root.querySelectorAll('[data-reveal]'));
    if (revealEls.length === 0) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -30px 0px' }
    );

    revealEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <main ref={pageRef} className="landing-page">
      <div className="landing-orbs" aria-hidden="true">
        <span className="orb orb-violet" />
        <span className="orb orb-cyan" />
      </div>

      <section className="landing-hero">
        <div className="landing-copy">
          <div className="landing-status-row">
            <div className="landing-kicker">
              <span className="kicker-dot" aria-hidden="true" />
              <span>CAMPUS RIDES, TOGETHER</span>
            </div>
            <Badge variant="info" className="landing-progress-badge">
              Marketplace in progress
            </Badge>
          </div>

          <h1>
            Your campus.
            <br />
            <span className="headline-gradient">Your route.</span>
            <br />
            Your RideMate.
          </h1>

          <p className="landing-subtitle">
            We’re building a simpler way for university students to coordinate shared rides around campus life.
          </p>

          <div className="landing-actions">
            <Button size="lg" onClick={() => navigate(user ? '/app' : '/signup')}>
              {user ? 'Go to my account' : 'Get started'}
            </Button>
            <Link className="landing-secondary-cta" to="/styleguide">
              Explore the styleguide <span aria-hidden="true">→</span>
            </Link>
          </div>

          {!configured && (
            <div className="backend-note" role="status">
              <span className="backend-note-dot" aria-hidden="true" />
              <span>Connect a Supabase project to enable account creation and sign in.</span>
            </div>
          )}

          <div className="landing-trust">
            <span className="trust-check" aria-hidden="true">✓</span>
            <span>Built for student communities · Foundation &amp; auth ready</span>
          </div>
        </div>

        <div className="landing-art" aria-hidden="true">
          <div className="art-grid" />
          <div className="art-glow" />
          <svg className="art-svg" viewBox="0 0 420 340" preserveAspectRatio="none" fill="none">
            <defs>
              <linearGradient id="routeGrad" x1="40" y1="260" x2="380" y2="80" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#8b5cf6" />
                <stop offset="50%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
            </defs>
            <path
              d="M52 248 C 120 245, 145 120, 210 170 C 275 220, 305 95, 368 92"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
            <path
              d="M52 248 C 120 245, 145 120, 210 170 C 275 220, 305 95, 368 92"
              stroke="url(#routeGrad)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </svg>

          <div className="art-node node-start">
            <span className="node-ping" />
            <span className="node-core" />
          </div>
          <div className="art-node node-end">
            <span className="node-ping" />
            <span className="node-core" />
          </div>

          <div className="art-label label-campus">CAMPUS</div>
          <div className="art-label label-home">YOUR NEIGHBORHOOD</div>

          <div className="art-emblem">
            <span>R</span>
          </div>
        </div>
      </section>

      <section className="landing-roadmap-banner" data-reveal aria-label="Development status">
        <div className="roadmap-banner-inner">
          <span className="roadmap-pill">Early Foundation</span>
          <p>
            The ride marketplace is still being built. Account sign-in is live once Supabase is connected; ride listings and matching arrive in upcoming phases.
          </p>
        </div>
      </section>

      <section className="landing-values" aria-label="RideMate values">
        {VALUE_ITEMS.map((item, idx) => (
          <article
            key={item.num}
            className="value-card"
            data-reveal
            style={{ '--reveal-delay': `${idx * 80}ms` }}
          >
            <div className="value-card-top">
              <span className="value-icon">{item.num}</span>
              <span className="value-tag">{item.tag}</span>
            </div>
            <h2>{item.title}</h2>
            <p>{item.body}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
